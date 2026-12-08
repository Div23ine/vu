import { describe, expect, it } from 'vitest';
import { runTool, parseNmapXml, parseNucleiJsonl } from './scanner-tools.js';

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
