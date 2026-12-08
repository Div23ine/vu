import { describe, expect, it } from 'vitest';
import { signInternalRequest } from '../routes/v1/internal-scans/hmac-auth.js';
import { collectFindings, isPublicIpv4, signature } from './scan-worker.js';

describe('scan worker target safety', () => {
  it('allows globally routable IPv4 and rejects private, loopback and reserved ranges', () => {
    expect(isPublicIpv4('8.8.8.8')).toBe(true);
    for (const address of [
      '0.0.0.1',
      '10.0.0.1',
      '100.64.0.1',
      '127.0.0.1',
      '169.254.169.254',
      '172.16.0.1',
      '192.0.2.1',
      '192.168.1.1',
      '192.88.99.1',
      '198.18.0.1',
      '198.51.100.1',
      '203.0.113.1',
      '224.0.0.1',
      '255.255.255.255',
    ]) {
      expect(isPublicIpv4(address), address).toBe(false);
    }
  });

  it('uses the same raw-body HMAC contract as the API callback guard', () => {
    const key = 'test-hmac-secret-that-is-at-least-32-bytes';
    const timestamp = '1796745600000';
    const path = '/api/v1/internal/scans/00000000-0000-4000-8000-000000000001/claim';
    const body = JSON.stringify({ queueJobId: 'scan:00000000-0000-4000-8000-000000000001' });
    expect(signature(key, timestamp, 'POST', path, body)).toBe(
      signInternalRequest(key, timestamp, 'POST', path, body),
    );
  });
});

describe('scan worker findings', () => {
  it('reports missing security headers without retaining cookie values', () => {
    const findings = collectFindings({
      statusCode: 200,
      headers: {
        server: 'nginx/1.24',
        'set-cookie': ['session=private-session-value; Path=/'],
      },
    });
    expect(findings.some((finding) => finding.title.includes('Content Security Policy'))).toBe(true);
    expect(findings.some((finding) => finding.title.includes('cookie security attributes'))).toBe(true);
    expect(JSON.stringify(findings)).not.toContain('private-session-value');
    expect(JSON.stringify(findings)).not.toContain('nginx/1.24');
  });
});
