# VUNVAULT container images (Task 97)

Five images, one recipe: the five Node services share
`docker/node-service.Dockerfile` (parametrised by `APP`).

## Build

```sh
REGISTRY=ghcr.io/div23ine TAG=dev GIT_SHA=$(git rev-parse HEAD) CREATED=$(date -u +%FT%TZ) \
NODE_BUILD_IMAGE=node:22-bookworm-slim@sha256:<digest> \
DISTROLESS_IMAGE=gcr.io/distroless/nodejs22-debian12:nonroot@sha256:<digest> \
docker buildx bake
```

`REGISTRY` and the two base-image digests come from CI repository variables
(Task 102) — **no digest is committed to git**,
because a stale committed digest is a silent supply-chain pin. Without
`NODE_BUILD_IMAGE`/`DISTROLESS_IMAGE` the build fails at the first `FROM`
(the ARGs have no defaults) rather than pulling `latest`.

## Why distroless

The final stage has no shell, no package manager and no ambient tooling: the
attack surface after a hypothetical RCE is a Node binary, the app's own code
and nothing to escalate with. Combined with `USER 65532`, a read-only root
filesystem (only `/tmp`, an emptyDir in Helm) and dropped capabilities, the
image assumes it will run inside a hostile cluster.

## Policy

`pnpm verify:docker` runs `scripts/verify-dockerfiles.mjs` over every
Dockerfile in the repo (rules: multi-stage, digest/ARG base images, numeric
non-root USER, no `latest`, no remote `ADD`, no pipe-to-shell, no
secret-shaped ARG/ENV, no privilege escalation, distroless finals, runner
checksums). CI fails on any violation — see `node-service.Dockerfile.test.md`
for the manual runtime checks a human runs once per base-image bump.
