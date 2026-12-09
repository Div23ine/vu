import { createHash, createHmac } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { hostname } from 'node:os';
import https from 'node:https';
import type { IncomingHttpHeaders } from 'node:http';
import { Worker, type Job } from 'bullmq';
import { redisOptionsFromUrl } from '../plugins/redis.js';
import { z } from 'zod';

// Keep the worker's runtime queue contract local: the contracts workspace currently exports TypeScript source,
// which Node's production runtime cannot load from node_modules without a TS loader.
const SCAN_QUEUE_NAME = 'scan';
const ScanJobPayload = z.object({
  jobId: z.string().uuid(),
  attempt: z.number().int().min(1),
  targetHost: z.string(),
  scanType: z.enum(['external', 'api', 'internal', 'network', 'mobile']),
  requestedBy: z.string().uuid().nullable(),
});

const Env = z.object({
  REDIS_URL: z.string().url(),
  API_INTERNAL_URL: z.string().url(),
  SCAN_RUNNER_URL: z.string().url(),
  SCAN_CONTROLLER_HMAC_KEY: z.string().min(32),
  SCAN_WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(8).default(2),
  SCAN_WORKER_TIMEOUT_MS: z.coerce.number().int().min(1000).max(600000).default(600000),
});
type WorkerEnv = z.infer<typeof Env>;

const ScannerFindingSchema = z.object({
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  title: z.string().max(200),
  description: z.string().max(4000),
  evidenceRedacted: z.string().max(2000).optional(),
  remediationGuidance: z.string().max(2000).optional(),
  cwe: z.string().max(32).optional(),
  cvss: z.number().min(0).max(10).optional(),
});
const ScannerResultSchema = z.object({
  findings: z.array(ScannerFindingSchema).max(500),
  phases: z.array(z.object({
    name: z.string().max(80),
    durationMs: z.number().int().nonnegative(),
    summary: z.string().max(160),
  })).max(8),
});
type ScannerResult = z.infer<typeof ScannerResultSchema>;

async function runIsolatedScanner(
  env: WorkerEnv,
  input: { host: string; ip: string; scanType: 'external' | 'api'; timeoutMs: number },
  onProgress: (progress: number) => Promise<void>,
): Promise<ScannerResult> {
  const response = await fetch(new URL('/scan', env.SCAN_RUNNER_URL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/x-ndjson' },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(input.timeoutMs + 15000),
  });
  if (!response.ok || response.body === null) {
    throw new Error(`scanner_runner_unavailable_${response.status}`);
  }
  const decoder = new TextDecoder();
  let pending = '';
  let result: ScannerResult | null = null;
  const consume = async (line: string): Promise<void> => {
    if (line.trim() === '') return;
    let event: unknown;
    try {
      event = JSON.parse(line) as unknown;
    } catch {
      throw new Error('scanner_runner_invalid_event');
    }
    const row = z.object({
      type: z.enum(['progress', 'result', 'error']),
      progress: z.number().int().min(1).max(99).optional(),
      error: z.string().optional(),
      data: ScannerResultSchema.optional(),
    }).parse(event);
    if (row.type === 'progress' && row.progress !== undefined) {
      await onProgress(row.progress);
    } else if (row.type === 'result' && row.data !== undefined) {
      result = row.data;
    } else if (row.type === 'error') {
      throw new Error(row.error ?? 'scanner_execution_failed');
    } else {
      throw new Error('scanner_runner_invalid_event');
    }
  };
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
    pending += decoder.decode(chunk, { stream: true });
    const lines = pending.split('\n');
    pending = lines.pop() ?? '';
    for (const line of lines) await consume(line);
  }
  pending += decoder.decode();
  if (pending.trim() !== '') await consume(pending);
  if (result === null) throw new Error('scanner_runner_incomplete_response');
  return result;
}

interface Finding {
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  evidenceRedacted?: string;
  remediationGuidance?: string;
  cwe?: string;
  cvss?: number;
}

export interface ProbeResult {
  statusCode: number;
  headers: IncomingHttpHeaders;
}

export function isPublicIpv4(address: string): boolean {
  const parts = address.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b, c] = parts as [number, number, number, number];
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 168 || (b === 0 && c === 0) || (b === 0 && c === 2) || (b === 88 && c === 99))) return false;
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  if (a === 255) return false;
  return true;
}

async function resolvePublicIpv4(host: string): Promise<string> {
  if (isIP(host) !== 0) throw new Error('Self-service scanner accepts domain names only');
  const records = await lookup(host, { all: true, verbatim: true });
  const ipv4Records = records.filter((record) => isIP(record.address) === 4);
  if (ipv4Records.length === 0 || ipv4Records.some((record) => !isPublicIpv4(record.address))) {
    throw new Error('Target DNS has no safe public IPv4 address');
  }
  return ipv4Records[0]!.address;
}

/**
 * Pin the HTTPS socket to the validated DNS answer. This avoids a second,
 * unvalidated DNS lookup between the public-address check and connection.
 * Redirects are never followed.
 */
async function probeHttps(host: string, address: string, timeoutMs: number): Promise<ProbeResult> {
  return await new Promise((resolve, reject) => {
    const request = https.request({
      hostname: host,
      servername: host,
      method: 'HEAD',
      path: '/',
      headers: { 'user-agent': 'VUNVAULT-SafeScan/1.0', accept: '*/*' },
      timeout: timeoutMs,
      lookup: (_hostname, _options, callback) => callback(null, address, 4),
    }, (response) => {
      const result = { statusCode: response.statusCode ?? 0, headers: response.headers };
      response.destroy();
      resolve(result);
    });
    request.on('timeout', () => request.destroy(new Error('Target request timed out')));
    request.on('error', reject);
    request.end();
  });
}

export function collectFindings(result: ProbeResult): Finding[] {
  const findings: Finding[] = [];
  const headers = result.headers;
  const missing: Array<{ name: string; title: string; guidance: string; cwe: string }> = [
    { name: 'strict-transport-security', title: 'HTTP Strict Transport Security is not configured', guidance: 'Configure Strict-Transport-Security with an appropriate max-age after confirming HTTPS works across the domain.', cwe: 'CWE-319' },
    { name: 'content-security-policy', title: 'Content Security Policy is not configured', guidance: 'Define a restrictive Content-Security-Policy and avoid unsafe-inline/unsafe-eval where possible.', cwe: 'CWE-693' },
    { name: 'x-content-type-options', title: 'MIME sniffing protection is missing', guidance: 'Set X-Content-Type-Options: nosniff.', cwe: 'CWE-693' },
    { name: 'referrer-policy', title: 'Referrer-Policy is not configured', guidance: 'Set a privacy-preserving Referrer-Policy such as strict-origin-when-cross-origin.', cwe: 'CWE-200' },
    { name: 'permissions-policy', title: 'Permissions-Policy is not configured', guidance: 'Set a Permissions-Policy that disables browser capabilities the application does not use.', cwe: 'CWE-693' },
  ];
  for (const item of missing) {
    if (headers[item.name] === undefined) {
      findings.push({
        severity: 'low',
        title: item.title,
        description: `The HTTPS response from the root path did not include ${item.name}.`,
        evidenceRedacted: `HTTP status: ${result.statusCode}; header: ${item.name} [absent]`,
        remediationGuidance: item.guidance,
        cwe: item.cwe,
      });
    }
  }
  if (headers.server !== undefined) {
    findings.push({
      severity: 'low',
      title: 'Origin server header is exposed',
      description: 'The HTTP response discloses a Server header that may reveal implementation details.',
      evidenceRedacted: `Server: ${String(headers.server).slice(0, 160)}`,
      remediationGuidance: 'Suppress or standardise the Server response header at the edge.',
      cwe: 'CWE-200',
    });
  }
  const cookies = headers['set-cookie'] ?? [];
  const cookieRows = Array.isArray(cookies) ? cookies : [cookies];
  for (const [index, cookie] of cookieRows.slice(0, 90).entries()) {
    const attributes = cookie.split(';').slice(1).map((part: string) => part.trim().toLowerCase().split('=')[0]);
    const absent = ['secure', 'httponly', 'samesite'].filter((flag) => !attributes.includes(flag));
    if (absent.length > 0) {
      findings.push({
        severity: 'medium',
        title: 'A response cookie is missing security attributes',
        description: `Set-Cookie entry ${index + 1} is missing: ${absent.join(', ')}.`,
        evidenceRedacted: `Set-Cookie entry ${index + 1}: cookie value withheld; missing attributes: ${absent.join(', ')}`,
        remediationGuidance: 'Set Secure, HttpOnly and an appropriate SameSite attribute on session cookies.',
        cwe: 'CWE-614',
      });
    }
  }
  return findings;
}

export function signature(key: string, timestamp: string, method: string, path: string, rawBody: string): string {
  const digest = createHash('sha256').update(rawBody).digest('hex');
  return createHmac('sha256', key).update(`${timestamp}.${method}.${path}.${digest}`).digest('hex');
}

async function callback<T>(env: WorkerEnv, path: string, payload: unknown): Promise<T> {
  const rawBody = JSON.stringify(payload);
  const timestamp = String(Date.now());
  // ssrf-ok: API_INTERNAL_URL is deployment-controlled; only fixed internal callback paths are used.
  const response = await fetch(new URL(path, env.API_INTERNAL_URL), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-vv-timestamp': timestamp,
      'x-vv-signature': signature(env.SCAN_CONTROLLER_HMAC_KEY, timestamp, 'POST', path, rawBody),
    },
    body: rawBody,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const message = await response.text().catch(() => '');
    throw new Error(`Internal scan callback ${path} returned ${response.status}: ${message.slice(0, 200)}`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function processScan(env: WorkerEnv, job: Job<unknown>): Promise<void> {
  const parsed = ScanJobPayload.safeParse(job.data);
  if (!parsed.success) throw new Error('Malformed scan queue payload');
  const payload = parsed.data;
  if (payload.scanType !== 'external' && payload.scanType !== 'api') {
    throw new Error('This worker only executes external and API web baseline scans');
  }
  let claimed = false;

  try {
    const claimPath = `/api/v1/internal/scans/${payload.jobId}/claim`;
    await callback(env, claimPath, { queueJobId: String(job.id ?? `scan:${payload.jobId}`), podName: hostname() });
    claimed = true;

    await callback(env, `/api/v1/internal/scans/${payload.jobId}/progress`, { progress: 10, etaSeconds: 20 });

    const address = await resolvePublicIpv4(payload.targetHost);
    await callback(env, `/api/v1/internal/scans/${payload.jobId}/progress`, { progress: 35, etaSeconds: 12 });
    const baseline = await probeHttps(payload.targetHost, address, Math.min(env.SCAN_WORKER_TIMEOUT_MS, 10000)).catch(() => null);
    const baselineFindings = baseline === null ? [] : collectFindings(baseline);
    const scannerResult = await runIsolatedScanner(env, {
      host: payload.targetHost,
      ip: address,
      scanType: payload.scanType as 'external' | 'api',
      timeoutMs: env.SCAN_WORKER_TIMEOUT_MS,
    }, async (progress) => {
      await callback(env, `/api/v1/internal/scans/${payload.jobId}/progress`, {
        progress,
        etaSeconds: Math.max(1, Math.ceil((100 - progress) / 10)),
      });
    });
    const findings: Finding[] = [...baselineFindings, ...scannerResult.findings].slice(0, 500);
    for (let offset = 0; offset < findings.length; offset += 90) {
      await callback(env, `/api/v1/internal/scans/${payload.jobId}/findings`, {
        findings: findings.slice(offset, offset + 90),
      });
    }
    await callback(env, `/api/v1/internal/scans/${payload.jobId}/progress`, { progress: 95, etaSeconds: 1 });
    await callback(env, `/api/v1/internal/scans/${payload.jobId}/complete`, {
      exitCode: 0,
      lineCount: 0,
      bytesStreamed: 0,
    });
  } catch (error) {
    if (claimed) {
      const finalAttempt = (job.attemptsMade + 1) >= (job.opts.attempts ?? 1);
      if (finalAttempt) {
        await callback(env, `/api/v1/internal/scans/${payload.jobId}/fail`, {
          reason: error instanceof Error ? error.message.slice(0, 280) : 'Scan failed',
          abortReason: 'error',
        }).catch(() => undefined);
      }
    }
    throw error;
  }
}

export function startScanWorker(env: WorkerEnv = Env.parse(process.env)) {
  const worker = new Worker(
    SCAN_QUEUE_NAME,
    (job) => processScan(env, job),
    {
      connection: redisOptionsFromUrl(env.REDIS_URL),
      concurrency: env.SCAN_WORKER_CONCURRENCY,
      lockDuration: 60_000,
      stalledInterval: 30_000,
      maxStalledCount: 2,
    },
  );
  return worker;
}

async function main(): Promise<void> {
  const worker = startScanWorker();
  const stop = async (): Promise<void> => {
    await worker.close();
    process.exit(0);
  };
  process.once('SIGTERM', () => void stop());
  process.once('SIGINT', () => void stop());
}

if (process.argv[1]?.endsWith('scan-worker.js') || process.argv[1]?.endsWith('scan-worker.ts')) {
  main().catch(() => process.exit(1));
}
