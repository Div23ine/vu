import { describe, expect, it } from 'vitest';
import { isPublicIpv4Target, parseNmapXml, parseNucleiJsonl, runSafeWebScanners, runTool } from './scanner-tools.js';

describe('scan tool output parsers', () => {
  it('maps risky open TCP services from Nmap XML without trusting closed ports', () => {
    const xml = `<?xml version="1.0"?>
<nmaprun>
 <host>
  <ports>
   <port protocol="tcp" portid="23"><state state="open" reason="syn-ack"/><service name="telnet" product="BusyBox" version="1.36"/></port>
   <port protocol="tcp" portid="3306"><state state="closed" reason="reset"/><service name="mysql"/></port>
   <port protocol="tcp" portid="6379"><state state="open" reason="syn-ack"/><service name="redis"/></port>
  </ports>
 </host>
</nmaprun>`;
    const findings = parseNmapXml(xml);
    expect(findings).toHaveLength(2);
    expect(findings[0]).toMatchObject({ severity: 'high', cwe: 'CWE-668' });
    expect(findings[1]).toMatchObject({ severity: 'critical', title: expect.stringContaining('Redis') });
  });

  it('parses Nuclei JSONL, ignores malformed and informational records, and caps evidence', () => {
    const rows = [
      '{not-json}',
      JSON.stringify({ info: { name: 'Informational template', severity: 'info' } }),
      JSON.stringify({
        info: {
          name: 'Exposed admin panel',
          severity: 'high',
          description: 'An administrative endpoint is publicly reachable.',
          remediation: 'Restrict access.',
          classification: { 'cvss-score': 8.1, 'cwe-id': ['CWE-284'] },
        },
        'matched-at': 'https://192.0.2.10/admin',
      }),
    ];
    const findings = parseNucleiJsonl(rows.join('\n'));
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      severity: 'high',
      title: 'Exposed admin panel',
      cvss: 8.1,
      cwe: 'CWE-284',
      remediationGuidance: 'Restrict access.',
    });
  });
});

describe('scanner process isolation', () => {
  it('uses argv without a shell and passes only the constructed tool environment', async () => {
    const result = await runTool(process.execPath, [
      '-e',
      'process.stdout.write(JSON.stringify(Object.keys(process.env).sort()))',
    ], { timeoutMs: 5000, maxStdoutBytes: 4096 });
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual(['HOME', 'LANG', 'PATH']);
  });
});

describe('scanner runner destination guard', () => {
  it('allows public IPv4 and refuses private, link-local and reserved destinations', () => {
    expect(isPublicIpv4Target('8.8.8.8')).toBe(true);
    for (const address of [
      '10.1.2.3',
      '100.64.0.1',
      '127.0.0.1',
      '169.254.169.254',
      '172.16.0.1',
      '192.0.0.8',
      '192.0.2.1',
      '192.168.1.1',
      '198.18.0.1',
      '198.51.100.1',
      '203.0.113.1',
      '224.0.0.1',
      '240.0.0.1',
      '8.8.8.999',
      '+8.8.8.8',
    ]) {
      expect(isPublicIpv4Target(address), address).toBe(false);
    }
  });
});

describe('scanner runner rejects unsafe targets', () => {
  it('rejects a private destination before starting any scanner process', async () => {
    await expect(runSafeWebScanners({
      host: 'owned.example.com',
      ip: '169.254.169.254',
      scanType: 'external',
      timeoutMs: 1000,
    })).rejects.toThrow('scanner_target_invalid');
  });
});
