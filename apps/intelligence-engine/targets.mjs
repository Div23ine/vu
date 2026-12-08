import { isIP } from 'node:net';
import { domainToASCII } from 'node:url';

const BLOCKED_DOMAIN_SUFFIXES = ['.localhost', '.local', '.internal', '.test', '.example', '.invalid', '.arpa'];

const IPV4_BLOCKED = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
];

function ipv4Number(value) {
  return value.split('.').reduce((total, octet) => (total * 256) + Number(octet), 0);
}

function inCidr(value, network, bits) {
  const shift = 32 - bits;
  return Math.floor(ipv4Number(value) / (2 ** shift)) ===
    Math.floor(ipv4Number(network) / (2 ** shift));
}

export function isPublicIp(value) {
  const version = isIP(value);
  if (version === 4) return !IPV4_BLOCKED.some(([network, bits]) => inCidr(value, network, bits));
  if (version === 6) {
    const ip = value.toLowerCase();
    // Global unicast only. Excludes loopback, link-local, unique-local,
    // multicast, IPv4-mapped and documentation space.
    return ip.startsWith('2') || ip.startsWith('3')
      ? !ip.startsWith('2001:db8:')
      : false;
  }
  return false;
}

export function normalizeTarget(type, raw) {
  if (typeof raw !== 'string' || raw.length > 256) throw new Error('Invalid target');
  const value = raw.trim();
  if (type === 'ip') {
    if (!isPublicIp(value)) throw new Error('Only globally routable public IP addresses can be investigated');
    return value;
  }
  if (type === 'domain') {
    const domain = domainToASCII(value.replace(/\.$/, '').toLowerCase());
    if (!domain || domain.length > 253 || domain.includes('://') ||
        domain === 'localhost' || BLOCKED_DOMAIN_SUFFIXES.some((suffix) => domain.endsWith(suffix)) ||
        isIP(domain) || !/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(domain)) {
      throw new Error('Enter a public fully-qualified domain name');
    }
    return domain;
  }
  if (type === 'bitcoin') {
    if (!/^(bc1[a-z0-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(value)) {
      throw new Error('Enter a valid-looking Bitcoin mainnet address');
    }
    return value;
  }
  if (type === 'evm') {
    if (!/^0x[a-fA-F0-9]{40}$/.test(value)) throw new Error('Enter a 20-byte EVM address');
    return value;
  }
  throw new Error('Unsupported investigation type');
}

export function classifyRdapEntity(rdap) {
  const entities = Array.isArray(rdap?.entities) ? rdap.entities : [];
  const names = [];
  for (const entity of entities) {
    const roles = Array.isArray(entity.roles) ? entity.roles : [];
    if (!roles.some((role) => ['registrant', 'administrative', 'technical', 'registrar'].includes(role))) continue;
    const vcard = entity.vcardArray?.[1];
    if (Array.isArray(vcard)) {
      for (const field of vcard) {
        if (['fn', 'org'].includes(field?.[0]) && typeof field[3] === 'string') names.push(field[3]);
      }
    }
    if (typeof entity.handle === 'string') names.push(entity.handle);
  }
  const unique = [...new Set(names.filter(Boolean))];
  return {
    entityNames: unique,
    entityType: unique.length ? 'registered organisation or network contact' : 'unknown',
    businessModel: 'unknown',
    confidence: unique.length ? 'low' : 'none',
    caveat: 'RDAP registration contacts do not prove beneficial ownership or whether an entity operates B2B or B2C.',
  };
}
