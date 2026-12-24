# VUNVAULT container images

Node services share docker/node-service.Dockerfile. The scan-worker image is
only the BullMQ controller and retains the API's distroless runtime. The
separate scan-runner image uses apps/scan-worker/Dockerfile.runner and contains
checksum-verified Nuclei/httpx binaries, a package-version-pinned Nmap, and a
commit-pinned Nuclei template set.

## Local scan worker

The API and worker must use the exact same Redis endpoint and BullMQ queue prefix
(the worker uses BullMQ's default `bull` prefix, matching the API producer), plus
the same `SCAN_CONTROLLER_HMAC_KEY`. The Compose worker reads `UPSTASH_REDIS_URL`
from `apps/api/.env`; it no longer creates a private Redis instance.

~~~sh
: \${NODE_BUILD_IMAGE:?set the pinned Node build image from repository variables}
: \${NMAP_VERSION:?set the pinned Nmap version}
: \${NMAP_PACKAGE:?set the exact Debian Nmap package version}
: \${NUCLEI_VERSION:?set the pinned Nuclei version}
: \${NUCLEI_SHA256:?set the Nuclei release archive checksum}
: \${HTTPX_VERSION:?set the pinned httpx version}
: \${HTTPX_SHA256:?set the httpx release archive checksum}
: \${NUCLEI_TEMPLATES_REF:?set the pinned templates tag or commit}

REGISTRY=local TAG=dev NODE_BUILD_IMAGE="$NODE_BUILD_IMAGE" \
  NMAP_VERSION="$NMAP_VERSION" NMAP_PACKAGE="$NMAP_PACKAGE" \
  NUCLEI_VERSION="$NUCLEI_VERSION" NUCLEI_SHA256="$NUCLEI_SHA256" \
  HTTPX_VERSION="$HTTPX_VERSION" HTTPX_SHA256="$HTTPX_SHA256" \
  NUCLEI_TEMPLATES_REF="$NUCLEI_TEMPLATES_REF" \
  docker buildx bake scan-worker scan-runner --load

API_INTERNAL_URL=http://host.docker.internal:8080 \
  docker compose --env-file apps/api/.env -f compose.scan.yaml config --quiet

# Only after the configuration check succeeds:
API_INTERNAL_URL=http://host.docker.internal:8080 \
  docker compose --env-file apps/api/.env -f compose.scan.yaml up -d
~~~

The worker runs as UID 65532, read-only, with all Linux capabilities dropped.
It rejects mixed public/private DNS answers and pins scanner requests to the
validated IP. External scans run HTTPX fingerprinting, a TCP connect Nmap
inventory of the top 100 ports, bounded Nuclei checks, and an HTTPS header
baseline. API scans run HTTPX and API-focused Nuclei checks. Redirects,
out-of-band callbacks, brute-force, fuzzing, intrusive and DoS template tags
are excluded. Tool processes receive only PATH, HOME and LANG and are spawned
with fixed argument arrays; no shell is used.

## Runtime hardening and current coverage

The scanner image is not distroless because Nmap needs runtime libraries. It
is digest-based, non-root, read-only, capability-dropped, has package-manager
binaries removed, and receives no Docker socket. The controller and scanner runner share only the private scanner network. The
runner receives no Redis URL, API URL, HMAC key, database credentials or Docker
socket. The controller alone connects to the API and shared Redis endpoint.

The current engine set is Nmap, HTTPX and Nuclei. OWASP ZAP, Subfinder,
testssl.sh, CIDR/network scans and internal-network scans are not enabled yet.
Production network egress controls remain a required deployment hardening
layer; target validation and IP pinning are additional application controls.

## Policy

pnpm verify:docker checks all Dockerfiles. The runner recipe is exempt from
the distroless-final-stage rule but must retain SHA-256 verification for every
downloaded release archive.
