import test from 'node:test';
import assert from 'node:assert/strict';
import { isPublicIp, normalizeTarget, classifyRdapEntity } from './targets.mjs';

test('accepts public IPv4 and IPv6 targets', () => {
  assert.equal(normalizeTarget('ip', '1.1.1.1'), '1.1.1.1');
  assert.equal(normalizeTarget('ip', '2606:4700:4700::1111'), '2606:4700:4700::1111');
});

test('rejects private, loopback, link-local and documentation IPs', () => {
  for (const ip of ['10.0.0.1', '127.0.0.1', '169.254.169.254', '192.168.1.2', '192.0.2.1', '224.0.0.1', '::1', 'fc00::1', '2001:db8::1']) {
    assert.equal(isPublicIp(ip), false, ip);
    assert.throws(() => normalizeTarget('ip', ip));
  }
});

test('normalizes public domains and rejects URL/localhost input', () => {
  assert.equal(normalizeTarget('domain', 'Example.COM.'), 'example.com');
  assert.throws(() => normalizeTarget('domain', 'http://example.com'));
  assert.throws(() => normalizeTarget('domain', 'service.localhost'));
  assert.throws(() => normalizeTarget('domain', 'internal.service.internal'));
});

test('validates Bitcoin and EVM address shapes', () => {
  assert.equal(normalizeTarget('bitcoin', '1BoatSLRHtKNngkdXEeobR76b53LETtpyT'), '1BoatSLRHtKNngkdXEeobR76b53LETtpyT');
  assert.equal(normalizeTarget('evm', '0x0000000000000000000000000000000000000001'), '0x0000000000000000000000000000000000000001');
  assert.throws(() => normalizeTarget('bitcoin', 'not-a-wallet'));
  assert.throws(() => normalizeTarget('evm', '0x1234'));
});

test('RDAP labels are explicitly low-confidence and not ownership proof', () => {
  const result = classifyRdapEntity({
    entities: [{ roles: ['registrant'], vcardArray: ['vcard', [['fn', {}, 'text', 'Example Networks Ltd']]] }],
  });
  assert.deepEqual(result.entityNames, ['Example Networks Ltd']);
  assert.equal(result.confidence, 'low');
  assert.match(result.caveat, /do not prove beneficial ownership/);
});
