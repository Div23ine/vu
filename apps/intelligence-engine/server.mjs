import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { resolveAny, reverse } from 'node:dns/promises';
import { normalizeTarget, classifyRdapEntity } from './targets.mjs';

const PORT = Number(process.env.PORT ?? 8090);
const SERVICE_TOKEN = process.env.INTELLIGENCE_SERVICE_TOKEN ?? '';
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_BODY_BYTES = 16 * 1024;

function authorised(request) {
  if (!SERVICE_TOKEN) return false;
  const supplied = request.headers.authorization ?? '';
  const expected = `Bearer ${SERVICE_TOKEN}`;
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error('Request body too large'), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('Request body must be valid JSON'), { status: 400 });
  }
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { accept: 'application/rdap+json, application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
  return response.json();
}

async function fetchText(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
  return response.text();
}

async function settledSource(name, work) {
  try {
    return { name, status: 'available', data: await work() };
  } catch (error) {
    return { name, status: 'unavailable', error: error instanceof Error ? error.message : 'Source unavailable' };
  }
}

async function investigateIp(ip) {
  const [rdap, bgp, ptr, reverseIp] = await Promise.all([
    settledSource('RDAP', () => fetchJson(`https://rdap.org/ip/${encodeURIComponent(ip)}`)),
    settledSource('BGPView', () => fetchJson(`https://api.bgpview.io/ip/${encodeURIComponent(ip)}`)),
    settledSource('Reverse DNS', async () => ({ names: await reverse(ip) })),
    settledSource('Reverse IP', async () => {
      const endpoint = process.env.REVERSE_IP_LOOKUP_URL ?? 'https://api.hackertarget.com/reverseiplookup/';
      const url = new URL(endpoint);
      url.searchParams.set('q', ip);
      const body = await fetchText(url);
      if (/API count exceeded|error|invalid/i.test(body)) {
        throw new Error(body.slice(0, 160));
      }
      return {
        domains: body.split(/\r?\n/)
          .map((line) => line.trim().toLowerCase())
          .filter((line) => /^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(line))
          .slice(0, 500),
      };
    }),
  ]);
  const rdapData = rdap.data;
  const bgpData = bgp.data?.data;
  const attribution = rdapData ? classifyRdapEntity(rdapData) : {
    entityNames: [], entityType: 'unknown', businessModel: 'unknown', confidence: 'none',
    caveat: 'No authoritative registration attribution was returned.',
  };
  return {
    type: 'ip',
    target: ip,
    summary: {
      networkName: bgpData?.name ?? rdapData?.name ?? null,
      country: bgpData?.country_code ?? rdapData?.country ?? null,
      asn: bgpData?.prefixes?.[0]?.asn?.asn ?? null,
      asnName: bgpData?.prefixes?.[0]?.asn?.name ?? null,
      reverseDns: ptr.data?.names ?? [],
      reverseIpDomains: reverseIp.data?.domains ?? [],
    },
    attribution,
    sources: [rdap, bgp, ptr, reverseIp].map(({ name, status, error }) => ({ name, status, ...(error ? { error } : {}) })),
  };
}

async function investigateDomain(domain) {
  const [dns, rdap] = await Promise.all([
    settledSource('DNS', async () => {
      const records = await resolveAny(domain);
      return records.map((record) => ({ ...record }));
    }),
    settledSource('RDAP', () => fetchJson(`https://rdap.org/domain/${encodeURIComponent(domain)}`)),
  ]);
  const records = dns.data ?? [];
  return {
    type: 'domain',
    target: domain,
    summary: {
      dnsRecords: records,
      addresses: records.filter((r) => r.address).map((r) => r.address),
      nameServers: records.filter((r) => r.type === 'NS').map((r) => r.value),
      mailExchangers: records.filter((r) => r.type === 'MX').map((r) => r.exchange),
      registrar: rdap.data?.entities?.find((entity) => entity.roles?.includes('registrar'))?.handle ?? null,
    },
    attribution: rdap.data ? classifyRdapEntity(rdap.data) : {
      entityNames: [], entityType: 'unknown', confidence: 'none',
      caveat: 'Domain registration data may be privacy-protected and does not prove operational ownership.',
    },
    sources: [dns, rdap].map(({ name, status, error }) => ({ name, status, ...(error ? { error } : {}) })),
  };
}

async function investigateBitcoin(address) {
  const base = (process.env.BITCOIN_ESPLORA_URL ?? 'https://blockstream.info/api').replace(/\/$/, '');
  const source = await settledSource('Bitcoin Esplora', async () => {
    const data = await fetchJson(`${base}/address/${encodeURIComponent(address)}`);
    const chain = data.chain_stats ?? {};
    const mempool = data.mempool_stats ?? {};
    return {
      fundedTransactions: chain.tx_count ?? 0,
      confirmedReceivedSats: chain.funded_txo_sum ?? 0,
      confirmedSpentSats: chain.spent_txo_sum ?? 0,
      mempoolTransactions: mempool.tx_count ?? 0,
      confirmedBalanceSats: (chain.funded_txo_sum ?? 0) - (chain.spent_txo_sum ?? 0),
    };
  });
  return {
    type: 'bitcoin',
    target: address,
    summary: source.data ?? {},
    attribution: {
      entityNames: [], entityType: 'unknown', businessModel: 'unknown', confidence: 'none',
      caveat: 'A Bitcoin address does not identify its owner. Attribution requires independently verified public labels or evidence.',
    },
    sources: [{ name: source.name, status: source.status, ...(source.error ? { error: source.error } : {}) }],
  };
}

async function investigateEvm(address) {
  const base = (process.env.BLOCKSCOUT_BASE_URL ?? 'https://eth.blockscout.com').replace(/\/$/, '');
  const source = await settledSource('Blockscout', () => fetchJson(`${base}/api/v2/addresses/${encodeURIComponent(address)}`));
  const data = source.data;
  return {
    type: 'evm',
    target: address,
    summary: data ? {
      isContract: Boolean(data.is_contract),
      contractName: data.name ?? null,
      coinBalance: data.coin_balance ?? null,
      transactionCount: data.transactions_count ?? null,
      tokenCount: data.token ?? null,
    } : {},
    attribution: {
      entityNames: data?.name ? [data.name] : [],
      entityType: data?.name ? (data.is_contract ? 'named smart contract' : 'labelled address') : 'unknown',
      businessModel: 'unknown',
      confidence: data?.name ? 'low' : 'none',
      caveat: 'Explorer labels and contract names are not proof of beneficial ownership or business model.',
    },
    sources: [{ name: source.name, status: source.status, ...(source.error ? { error: source.error } : {}) }],
  };
}

async function runInvestigation(body) {
  if (body?.policyAccepted !== true || typeof body.policyVersion !== 'string' || !body.policyVersion.trim()) {
    throw Object.assign(new Error('The current intelligence policy must be accepted before investigation'), { status: 422, code: 'policy_acceptance_required' });
  }
  let target;
  try {
    target = normalizeTarget(body.type, body.target);
  } catch (error) {
    throw Object.assign(error instanceof Error ? error : new Error('Invalid target'), {
      status: 422,
      code: 'invalid_target',
    });
  }
  let result;
  if (body.type === 'ip') result = await investigateIp(target);
  else if (body.type === 'domain') result = await investigateDomain(target);
  else if (body.type === 'bitcoin') result = await investigateBitcoin(target);
  else result = await investigateEvm(target);
  return {
    ...result,
    policyVersion: body.policyVersion,
    observedAt: new Date().toISOString(),
    disclaimer: 'Attribution is evidence-based and may be incomplete. Network registration, wallet labels and service categories do not establish the identity of a natural person.',
  };
}

function send(response, status, body) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    return send(response, 200, { status: 'ok', service: 'vunvault-intelligence-engine' });
  }
  if (request.method !== 'POST' || request.url !== '/v1/investigations') {
    return send(response, 404, { error: 'not_found' });
  }
  if (!authorised(request)) return send(response, 401, { error: 'unauthorized' });
  try {
    const body = await readJson(request);
    const result = await runInvestigation(body);
    return send(response, 200, { data: result });
  } catch (error) {
    const status = Number.isInteger(error?.status) ? error.status : 502;
    return send(response, status, {
      error: error?.code ?? (status === 502 ? 'source_unavailable' : 'invalid_request'),
      message: error instanceof Error ? error.message : 'Investigation failed',
    });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  process.stdout.write(`VUNVAULT Intelligence Engine listening on ${PORT}\\n`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
