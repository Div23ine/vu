import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface ScannerFinding {
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  evidenceRedacted?: string;
  remediationGuidance?: string;
  cwe?: string;
  cvss?: number;
}

export interface ToolResult {
  stdout: string;
  stderrTail: string;
  exitCode: number;
  durationMs: number;
}

const TOOL_ENV = {
  PATH: '/usr/local/bin:/usr/bin:/bin',
  HOME: '/tmp',
  LANG: 'C.UTF-8',
} as const;

export async function runTool(
  bin: string,
  argv: string[],
  options: { timeoutMs: number; maxStdoutBytes: number; signal?: AbortSignal },
): Promise<ToolResult> {
  return await new Promise((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(new Error('scan_aborted'));
      return;
    }
    const startedAt = Date.now();
    const child = spawn(bin, argv, {
      shell: false,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: TOOL_ENV,
    });
    const stdout: Buffer[] = [];
    let stdoutBytes = 0;
    let stderrTail = Buffer.alloc(0);
    let settled = false;
    let timedOut = false;
    let outputExceeded = false;
    let killTimer: ReturnType<typeof setTimeout> | undefined;

    const killGroup = (signal: NodeJS.Signals): void => {
      if (child.pid === undefined) return;
      try {
        process.kill(-child.pid, signal);
      } catch {
        child.kill(signal);
      }
    };
    const terminate = (): void => {
      killGroup('SIGTERM');
      killTimer = setTimeout(() => killGroup('SIGKILL'), 3000);
      killTimer.unref();
    };
    const timer = setTimeout(() => {
      timedOut = true;
      terminate();
    }, options.timeoutMs);
    timer.unref();

    const onAbort = (): void => terminate();
    options.signal?.addEventListener('abort', onAbort, { once: true });

    child.stdout?.on('data', (chunk: Buffer) => {
      stdoutBytes += chunk.length;
      if (stdoutBytes > options.maxStdoutBytes) {
        outputExceeded = true;
        terminate();
        return;
      }
      stdout.push(Buffer.from(chunk));
    });
    child.stderr?.on('data', (chunk: Buffer) => {
      stderrTail = Buffer.concat([stderrTail, chunk]);
      if (stderrTail.length > 64 * 1024) stderrTail = stderrTail.subarray(-64 * 1024);
    });
    child.once('error', (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (killTimer !== undefined) clearTimeout(killTimer);
      options.signal?.removeEventListener('abort', onAbort);
      reject(error);
    });
    child.once('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (killTimer !== undefined) clearTimeout(killTimer);
      options.signal?.removeEventListener('abort', onAbort);
      if (options.signal?.aborted) {
        reject(new Error('scan_aborted'));
        return;
      }
      if (timedOut) {
        reject(new Error('scanner_timeout'));
        return;
      }
      if (outputExceeded) {
        reject(new Error('scanner_output_limit'));
        return;
      }
      if (code !== 0) {
        reject(new Error(`scanner_exit_${code}`));
        return;
      }
      resolve({
        stdout: Buffer.concat(stdout).toString('utf8'),
        // Stderr is deliberately not returned to callers: tools can echo target data.
        stderrTail: stderrTail.length > 0 ? '[scanner diagnostic output suppressed]' : '',
        exitCode: code ?? 1,
        durationMs: Date.now() - startedAt,
      });
    });
  });
}

export function isPublicIpv4Target(address: string): boolean {
  const octets = address.split('.');
  if (octets.length !== 4 || octets.some((part) => !/^\\d{1,3}$/.test(part))) return false;
  const parts = octets.map(Number);
  if (parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b, c] = parts as [number, number, number, number];
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (
    a === 192 &&
    (b === 168 || (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99))
  ) {
    return false;
  }
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

function safeTarget(host: string, ip: string): void {
  if (
    host.length > 253 ||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}\.?$/i.test(host) ||
    !isPublicIpv4Target(ip) ||
    host.startsWith('-') ||
    ip.startsWith('-')
  ) {
    throw new Error('scanner_target_invalid');
  }
}

function xmlAttribute(source: string, name: string): string | null {
  const match = new RegExp('(?:^|\\s)' + name + '="([^"]*)"').exec(source);
  return match?.[1] ?? null;
}

export function parseNmapXml(xml: string): ScannerFinding[] {
  const findings: ScannerFinding[] = [];
  const ports = xml.matchAll(/<port\s+([^>]+)>([\s\S]*?)<\/port>/g);
  const riskyPorts = new Map<
    number,
    { severity: ScannerFinding['severity']; name: string; guidance: string }
  >([
    [
      21,
      {
        severity: 'medium',
        name: 'FTP',
        guidance: 'Disable cleartext FTP and use SFTP or an appropriately configured secure transfer service.',
      },
    ],
    [
      23,
      {
        severity: 'high',
        name: 'Telnet',
        guidance: 'Disable Telnet and use SSH with strong authentication.',
      },
    ],
    [
      445,
      {
        severity: 'high',
        name: 'SMB',
        guidance: 'Do not expose SMB directly to the public internet; restrict it to trusted private networks.',
      },
    ],
    [
      3389,
      {
        severity: 'high',
        name: 'RDP',
        guidance: 'Restrict remote desktop behind a VPN or zero-trust access gateway and enforce MFA.',
      },
    ],
    [
      1433,
      {
        severity: 'high',
        name: 'Microsoft SQL Server',
        guidance: 'Remove direct public database exposure and restrict access to trusted application networks.',
      },
    ],
    [
      3306,
      {
        severity: 'high',
        name: 'MySQL',
        guidance: 'Remove direct public database exposure and restrict access to trusted application networks.',
      },
    ],
    [
      5432,
      {
        severity: 'high',
        name: 'PostgreSQL',
        guidance: 'Remove direct public database exposure and restrict access to trusted application networks.',
      },
    ],
    [
      6379,
      {
        severity: 'critical',
        name: 'Redis',
        guidance: 'Remove public Redis exposure immediately; bind to trusted interfaces and require authenticated, network-restricted access.',
      },
    ],
    [
      27017,
      {
        severity: 'high',
        name: 'MongoDB',
        guidance: 'Remove direct public database exposure and restrict access to trusted application networks.',
      },
    ],
  ]);
  for (const match of ports) {
    const attrs = match[1] ?? '';
    const body = match[2] ?? '';
    if (xmlAttribute(body, 'state') !== 'open' && !/<state\s+state="open"/.test(body)) continue;
    const port = Number(xmlAttribute(attrs, 'portid'));
    const risky = riskyPorts.get(port);
    if (risky === undefined) continue;
    const serviceTag = /<service\s+([^>]+)\/?\s*>/.exec(body)?.[1] ?? '';
    const service = xmlAttribute(serviceTag, 'name') ?? risky.name;
    const product = xmlAttribute(serviceTag, 'product');
    const version = xmlAttribute(serviceTag, 'version');
    findings.push({
      severity: risky.severity,
      title: `Public ${risky.name} service detected on TCP/${port}`,
      description:
        `A TCP connect scan identified an open ${service} service on the authorised public target.`,
      evidenceRedacted: `TCP/${port} open ${service}${product ? ` · ${product}` : ''}${version ? ` ${version}` : ''}`,
      remediationGuidance: risky.guidance,
      cwe: port === 23 || port === 21 ? 'CWE-319' : 'CWE-668',
    });
  }
  return findings;
}

function severity(value: unknown): ScannerFinding['severity'] | null {
  if (
    value === 'critical' ||
    value === 'high' ||
    value === 'medium' ||
    value === 'low'
  ) {
    return value;
  }
  return null;
}

export function parseNucleiJsonl(output: string): ScannerFinding[] {
  const findings: ScannerFinding[] = [];
  for (const line of output.split(/\r?\n/)) {
    if (line.trim() === '') continue;
    let row: Record<string, unknown>;
    try {
      row = JSON.parse(line) as Record<string, unknown>;
    } catch {
      continue;
    }
    const info = (row.info ?? {}) as Record<string, unknown>;
    const classification = (info.classification ?? {}) as Record<string, unknown>;
    const level = severity(info.severity);
    if (level === null) continue;
    const title = typeof info.name === 'string' ? info.name : 'Nuclei security finding';
    const description = typeof info.description === 'string' && info.description.trim() !== ''
      ? info.description
      : 'A pinned, non-intrusive Nuclei template matched the authorised target.';
    const cvssRaw = classification['cvss-score'];
    const cvss = typeof cvssRaw === 'number'
      ? cvssRaw
      : typeof cvssRaw === 'string' && cvssRaw.trim() !== '' && Number.isFinite(Number(cvssRaw))
        ? Number(cvssRaw)
        : undefined;
    const cweRaw = classification['cwe-id'];
    const cwe = Array.isArray(cweRaw) && typeof cweRaw[0] === 'string' ? cweRaw[0] : undefined;
    const matched = typeof row['matched-at'] === 'string' ? row['matched-at'] : '';
    const remediation = typeof info.remediation === 'string' ? info.remediation : undefined;
    findings.push({
      severity: level,
      title: title.slice(0, 200),
      description: description.slice(0, 4000),
      ...(matched ? { evidenceRedacted: `Matched target: ${matched.slice(0, 500)}` } : {}),
      ...(remediation ? { remediationGuidance: remediation.slice(0, 2000) } : {}),
      ...(cwe ? { cwe } : {}),
      ...(cvss !== undefined && cvss >= 0 && cvss <= 10 ? { cvss } : {}),
    });
  }
  return findings;
}

export interface SafeScanResult {
  findings: ScannerFinding[];
  phases: Array<{ name: string; durationMs: number; summary: string }>;
}

export async function runSafeWebScanners(input: {
  host: string;
  ip: string;
  scanType: 'external' | 'api';
  timeoutMs: number;
  signal?: AbortSignal;
  onPhase?: (name: string, progress: number) => Promise<void>;
}): Promise<SafeScanResult> {
  safeTarget(input.host, input.ip);
  const directory = await mkdtemp(join(tmpdir(), 'vv-scan-'));
  try {
    // Every URL points to the already-validated IP. Host and SNI are supplied
    // separately, so scanner tools never perform a second DNS lookup.
    const targets = join(directory, 'targets.txt');
    await writeFile(targets, `http://${input.ip}\nhttps://${input.ip}\n`, { mode: 0o600 });
    const headers = ['-H', `Host: ${input.host}`, '-sni', input.host];
    const findings: ScannerFinding[] = [];
    const phases: SafeScanResult['phases'] = [];

    await input.onPhase?.('HTTP fingerprint', 42);
    const httpx = await runTool('/usr/local/bin/httpx', [
      '-json', '-silent', '-status-code', '-title', '-tech-detect',
      '-timeout', '8', '-threads', '2', '-rl', '10', '-retries', '0',
      '-rstr', '1048576', '-rsts', '262144', '-no-fallback-scheme', '-exclude', 'private-ips',
      ...headers, '-l', targets,
    ], {
      timeoutMs: Math.min(input.timeoutMs, 45_000),
      maxStdoutBytes: 1024 * 1024,
      signal: input.signal,
    });
    phases.push({
      name: 'HTTP fingerprint',
      durationMs: httpx.durationMs,
      summary: httpx.stdout.trim().split(/\r?\n/).filter(Boolean).length > 0
        ? 'HTTP service fingerprint completed'
        : 'No HTTP service responded',
    });

    if (input.scanType === 'external') {
      await input.onPhase?.('TCP service inventory', 60);
      const nmap = await runTool('/usr/bin/nmap', [
        '-sT', '-Pn', '-n', '--top-ports', '100', '-sV', '--version-light',
        '--max-rate', '50', '--max-retries', '1', '--host-timeout', '120s',
        '-oX', '-', input.ip,
      ], {
        timeoutMs: Math.min(input.timeoutMs, 150_000),
        maxStdoutBytes: 3 * 1024 * 1024,
        signal: input.signal,
      });
      findings.push(...parseNmapXml(nmap.stdout));
      phases.push({
        name: 'TCP service inventory',
        durationMs: nmap.durationMs,
        summary: 'TCP connect inventory completed',
      });
    }

    await input.onPhase?.('Safe template checks', input.scanType === 'api' ? 70 : 78);
    const tags = input.scanType === 'api'
      ? 'api,swagger,graphql,jwt,cors,exposure,misconfig,cve'
      : 'cve,exposure,misconfig,tech';
    const nuclei = await runTool('/usr/local/bin/nuclei', [
      '-l', targets, '-jsonl', '-silent',
      '-H', `Host: ${input.host}`, '-sni', input.host,
      '-severity', 'critical,high,medium,low',
      '-tags', tags, '-exclude-tags', 'dos,bruteforce,intrusive,fuzz,headless,code',
      '-rl', '10', '-c', '2', '-timeout', '8', '-retries', '0',
      '-response-size-read', '1048576', '-response-size-save', '262144',
      '-disable-redirects', '-restrict-local-network-access', '-duc', '-ni',
      '-t', '/opt/nuclei-templates',
    ], {
      timeoutMs: Math.min(input.timeoutMs, 240_000),
      maxStdoutBytes: 5 * 1024 * 1024,
      signal: input.signal,
    });
    findings.push(...parseNucleiJsonl(nuclei.stdout));
    phases.push({
      name: 'Safe template checks',
      durationMs: nuclei.durationMs,
      summary: 'Nuclei safe-template checks completed',
    });
    return { findings, phases };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
