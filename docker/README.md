# VUNVAULT container images (Task 97)

Node services share `docker/node-service.Dockerfile`. The `scan-worker` image target reuses the API build (the worker entrypoint is compiled into that image) and starts the worker as a separate process; it does not start the API server.

## Local scan worker

The API and worker must share the same Redis instance and
`SCAN_CONTROLLER_HMAC_KEY`. With the API running locally on port 8080, set
`UPSTASH_REDIS_URL=redis://127.0.0.1:6379` in `apps/api/.env`.

```sh
: ${NODE_BUILD_IMAGE:?set the pinned node build image from repository variables}
: ${DISTROLESS_IMAGE:?set the pinned distroless image from repository variables}
REGISTRY=local TAG=dev NODE_BUILD_IMAGE="$NODE_BUILD_IMAGE" DISTROLESS_IMAGE="$DISTROLESS_IMAGE" \
  docker buildx bake scan-worker --load

# apps/api/.env must contain the same SCAN_CONTROLLER_HMAC_KEY as the API.
API_INTERNAL_URL=http://host.docker.internal:8080 \
  docker compose --env-file apps/api/.env -f compose.scan.yaml up -d
```

The worker container runs as UID 65532, read-only, with all Linux capabilities
dropped. It performs one HTTPS HEAD request against a DNS-validated public IPv4
address; it does not follow redirects or read the response body. Queue retries
and stalled-job recovery are handled by BullMQ.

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
