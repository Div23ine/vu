# VUNVAULT container images (Task 97)

Node services share `docker/node-service.Dockerfile`. The `scan-worker` image target reuses the API build (the worker entrypoint is compiled into that image) and starts the worker as a separate process; it does not start the API server.

## Build

```sh
REGISTRY=ghcr.io/div23ine TAG=dev GIT_SHA=$(git rev-parse HEAD) CREATED=$(date -u +%FT%TZ) \
NODE_BUILD_IMAGE=node:22-bookworm-slim@sha256:<digest> \
DISTROLESS_IMAGE=gcr.io/distroless/nodejs22-debian12:nonroot@sha256:<digest> \
NMAP_VERSION=… NUCLEI_VERSION=… NUCLEI_SHA256=… HTTPX_VERSION=… HTTPX_SHA256=… \
TESTSSL_VERSION=… TESTSSL_SHA256=… NUCLEI_TEMPLATES_REF=… \
docker buildx bake

# Run the worker process from the scan-worker image (Redis + API must be reachable).
docker run --rm --read-only --cap-drop ALL --user 65532:65532 --tmpfs /tmp \\
  --env-file apps/api/.env ghcr.io/div23ine/vv/scan-worker:dev dist/workers/scan-worker.js
```

`REGISTRY`, the two base-image digests and the tool versions/checksums come
from CI repository variables (Task 102) — **no digest is committed to git**,
because a stale committed digest is a silent supply-chain pin. Without
`NODE_BUILD_IMAGE`/`DISTROLESS_IMAGE` the build fails at the first `FROM`
(the ARGs have no defaults) rather than pulling `latest`.

## Local scan worker

The API and worker must share the same Redis instance and
`SCAN_CONTROLLER_HMAC_KEY`. With the API running locally on port 8080:

```sh
# Build the separate worker tag from the API workspace.
: ${NODE_BUILD_IMAGE:?set the pinned node build image from repository variables}
: ${DISTROLESS_IMAGE:?set the pinned distroless image from repository variables}
REGISTRY=local TAG=dev NODE_BUILD_IMAGE="$NODE_BUILD_IMAGE" DISTROLESS_IMAGE="$DISTROLESS_IMAGE" \\
  docker buildx bake scan-worker --load

# Set these in the shell or a gitignored .env file:
export SCAN_CONTROLLER_HMAC_KEY='<same value configured for the API>'
export API_INTERNAL_URL='http://host.docker.internal:8080'

# Start the Redis queue and the hardened worker container.
docker compose -f compose.scan.yaml up -d
```

Set the API's `UPSTASH_REDIS_URL=redis://127.0.0.1:6379` (the API's Redis
secret name) so the producer and consumer use the same queue. The worker uses
`REDIS_URL` directly; both connect to the same Redis instance.
The worker container runs as UID 65532, read-only, with all Linux capabilities
dropped. It only performs a single HTTPS HEAD request against a DNS-validated
public IPv4 address; it does not follow redirects or read the response body.

## Why distroless

The final stage has no shell, no package manager and no ambient tooling: the
attack surface after a hypothetical RCE is a Node binary, the app's own code
and nothing to escalate with. Combined with `USER 65532`, a read-only root
filesystem (only `/tmp`, an emptyDir in Helm) and dropped capabilities, the
image assumes it will run inside a hostile cluster. The worker uses a minimal public-web baseline probe. It does not yet bundle Nmap, Nuclei, httpx or ZAP; those engines must be added as separately pinned, sandboxed scanner images before the broader scanner catalogue is enabled.

## Policy

`pnpm verify:docker` runs `scripts/verify-dockerfiles.mjs` over every
Dockerfile in the repo (rules: multi-stage, digest/ARG base images, numeric
non-root USER, no `latest`, no remote `ADD`, no pipe-to-shell, no
secret-shaped ARG/ENV, no privilege escalation, distroless finals, runner
checksums). CI fails on any violation — see `node-service.Dockerfile.test.md`
for the manual runtime checks a human runs once per base-image bump.
