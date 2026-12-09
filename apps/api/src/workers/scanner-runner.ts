import { createServer } from 'node:http';
import { z } from 'zod';
import { runSafeWebScanners } from './scanner-tools.js';

const RequestSchema = z.object({
  host: z.string().min(1).max(253),
  ip: z.string().min(7).max(15),
  scanType: z.enum(['external', 'api']),
  timeoutMs: z.number().int().min(1000).max(600000),
});
const FindingSchema = z.object({
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  title: z.string().max(200),
  description: z.string().max(4000),
  evidenceRedacted: z.string().max(2000).optional(),
  remediationGuidance: z.string().max(2000).optional(),
  cwe: z.string().max(32).optional(),
  cvss: z.number().min(0).max(10).optional(),
});
const ResponseSchema = z.object({
  findings: z.array(FindingSchema).max(500),
  phases: z.array(z.object({
    name: z.string().max(80),
    durationMs: z.number().int().nonnegative(),
    summary: z.string().max(160),
  })).max(8),
});

async function readJson(request: import('node:http').IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of request) {
    const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += part.length;
    if (bytes > 16 * 1024) throw new Error('request_too_large');
    chunks.push(part);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}

const port = Number(process.env.PORT ?? 8081);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('Invalid scanner runner port');
}

const server = createServer(async (request, response) => {
  response.setHeader('content-type', 'application/json; charset=utf-8');
  response.setHeader('cache-control', 'no-store');
  if (request.method === 'GET' && request.url === '/healthz') {
    response.writeHead(200).end(JSON.stringify({ ok: true }));
    return;
  }
  if (request.method !== 'POST' || request.url !== '/scan') {
    response.writeHead(404).end(JSON.stringify({ error: 'not_found' }));
    return;
  }
  let input: z.infer<typeof RequestSchema>;
  try {
    input = RequestSchema.parse(await readJson(request));
  } catch {
    response.writeHead(422).end(JSON.stringify({ error: 'invalid_scan_request' }));
    return;
  }
  response.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8' });
  const controller = new AbortController();
  response.on('close', () => {
    if (!response.writableEnded) controller.abort();
  });
  try {
    const result = await runSafeWebScanners({
      ...input,
      signal: controller.signal,
      onPhase: async (name, progress) => {
        response.write(JSON.stringify({ type: 'progress', name, progress }) + '\n');
      },
    });
    const output = ResponseSchema.parse({
      findings: result.findings.slice(0, 500),
      phases: result.phases.slice(0, 8),
    });
    response.end(JSON.stringify({ type: 'result', data: output }) + '\n');
  } catch (error) {
    const reason = error instanceof Error && ['scanner_timeout', 'scanner_output_limit', 'scanner_target_invalid'].includes(error.message)
      ? error.message
      : 'scanner_execution_failed';
    response.end(JSON.stringify({ type: 'error', error: reason }) + '\n');
  }
});

server.listen(port, '0.0.0.0');
const stop = (): void => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
};
process.once('SIGTERM', stop);
process.once('SIGINT', stop);
