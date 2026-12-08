# VUNVAULT Intelligence Engine

An internal, read-only enrichment service for IP, domain, Bitcoin and EVM address investigations. It is intended to run on a private Docker network and be called by the authenticated VUNVAULT API; do not publish port 8090 directly to the Internet.

## Supported investigation types

- \`ip\`: RDAP registration, BGPView ASN/network data, reverse DNS and reverse-IP domain discovery (HackerTarget's public endpoint; subject to its rate limits).
- \`domain\`: DNS records and RDAP registration data.
- \`bitcoin\`: Bitcoin mainnet address activity through an Esplora-compatible API.
- \`evm\`: EVM address/contract metadata through Blockscout.

This first implementation is passive intelligence enrichment. It does not perform port scanning, vulnerability testing, wallet signing, private-key recovery or transaction broadcasting. Nmap/Nuclei/ZAP remain a separate authorised scan execution service.

## Internal API

- \`GET /health\` — container health check.
- \`POST /v1/investigations\` — requires \`Authorization: Bearer <INTELLIGENCE_SERVICE_TOKEN>\`.

Example body:

\`\`\`json
{
  "type": "ip",
  "target": "1.1.1.1",
  "policyAccepted": true,
  "policyVersion": "intelligence-v1"
}
\`\`\`

Supported \`type\` values: \`ip\`, \`domain\`, \`bitcoin\`, \`evm\`.

The policy acceptance flag is a service-side guard, not a replacement for API-side identity, consent, audit and target-scope checks. The frontend must never receive the service token.

## Build

Pass digest-pinned values for \`NODE_BUILD_IMAGE\` and \`DISTROLESS_IMAGE\`:

\`\`\`sh
docker build \
  --build-arg NODE_BUILD_IMAGE='node:22-bookworm-slim@sha256:<approved-digest>' \
  --build-arg DISTROLESS_IMAGE='gcr.io/distroless/nodejs22-debian12:nonroot@sha256:<approved-digest>' \
  -f apps/intelligence-engine/Dockerfile \
  -t vv/intelligence-engine:dev .
\`\`\`

## Local test with Docker Compose

Run from the repository root. Supply digest-pinned base images and one random token:

```sh
export NODE_BUILD_IMAGE='node:22-bookworm-slim@sha256:<approved-digest>'
export DISTROLESS_IMAGE='gcr.io/distroless/nodejs22-debian12:nonroot@sha256:<approved-digest>'
export INTELLIGENCE_SERVICE_TOKEN="$(openssl rand -hex 32)"
docker compose -f docker-compose.intelligence.yml up --build -d

curl http://127.0.0.1:8090/health
curl -sS http://127.0.0.1:8090/v1/investigations \
  -H "Authorization: Bearer $INTELLIGENCE_SERVICE_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"type":"ip","target":"1.1.1.1","policyAccepted":true,"policyVersion":"intelligence-v1"}'
```

For the VUNVAULT API running directly on the host, set `INTELLIGENCE_ENGINE_URL=http://127.0.0.1:8090` and the same `INTELLIGENCE_SERVICE_TOKEN` in `apps/api/.env`. If the API is also containerised, use the Compose service DNS name `http://intelligence-engine:8090` and attach both containers to the same private bridge network. The Compose file binds the test port to loopback only.

## Runtime configuration

- \`INTELLIGENCE_SERVICE_TOKEN\` — required runtime-only bearer secret.
- \`PORT\` — defaults to 8090.
- \`BITCOIN_ESPLORA_URL\` — optional Esplora-compatible endpoint; defaults to Blockstream's public API.
- \`BLOCKSCOUT_BASE_URL\` — optional Blockscout instance; defaults to Ethereum mainnet Blockscout.

Run with a private network and a runtime secret:

\`\`\`sh
docker run --rm --network <private-vv-network> \
  -e INTELLIGENCE_SERVICE_TOKEN='<runtime-secret>' \
  -p 127.0.0.1:8090:8090 vv/intelligence-engine:dev
\`\`\`

The host bind is loopback-only for local testing. In production, omit host port publishing and let only the API service reach the container.

## Attribution limitations

RDAP registrant/technical contacts, ASN operators, explorer labels and contract names are not proof of beneficial ownership. A wallet address by itself cannot establish whether its controller is an individual, a B2B business or a B2C service. The response therefore reports unknown attribution unless a source provides a label, and labels carry low confidence until independently verified.
