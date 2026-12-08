// VUNVAULT image builds.
// Every base image is supplied by CI as a digest-pinned reference; there are no
// floating base-image defaults. Runtime secrets are injected by the deployer.

variable "REGISTRY" { default = "" }
variable "TAG" { default = "dev" }
variable "GIT_SHA" { default = "" }
variable "CREATED" { default = "" }
variable "NODE_BUILD_IMAGE" { default = "" }
variable "DISTROLESS_IMAGE" { default = "" }
variable "NMAP_VERSION" { default = "" }
variable "NMAP_PACKAGE" { default = "" }
variable "NUCLEI_VERSION" { default = "" }
variable "NUCLEI_SHA256" { default = "" }
variable "HTTPX_VERSION" { default = "" }
variable "HTTPX_SHA256" { default = "" }
variable "NUCLEI_TEMPLATES_REF" { default = "" }

group "default" {
  targets = [
    "api",
    "scan-worker",
    "scan-runner",
    "broadcast-worker",
    "notify-worker",
    "uamp-worker",
    "maintenance-worker",
    "intelligence-engine",
  ]
}

target "_common" {
  context   = "."
  platforms = ["linux/amd64"]
  args = {
    NODE_BUILD_IMAGE = NODE_BUILD_IMAGE
    DISTROLESS_IMAGE = DISTROLESS_IMAGE
    GIT_REVISION     = GIT_SHA
    CREATED          = CREATED
  }
  cache-from = ["type=gha"]
  cache-to   = ["type=gha,mode=max"]
  provenance = true
  sbom       = true
}

target "api" {
  inherits   = ["_common"]
  dockerfile = "docker/node-service.Dockerfile"
  args       = { APP = "api" }
  tags = ["${REGISTRY}/vv/api:${TAG}", "${REGISTRY}/vv/api:${GIT_SHA}"]
}

target "scan-worker" {
  inherits   = ["_common"]
  dockerfile = "docker/node-service.Dockerfile"
  args       = { APP = "api" }
  tags = ["${REGISTRY}/vv/scan-controller:${TAG}", "${REGISTRY}/vv/scan-controller:${GIT_SHA}"]
}

target "scan-runner" {
  inherits   = ["_common"]
  dockerfile = "apps/scan-worker/Dockerfile.runner"
  args = {
    NODE_BUILD_IMAGE      = NODE_BUILD_IMAGE
    NMAP_VERSION          = NMAP_VERSION
    NMAP_PACKAGE          = NMAP_PACKAGE
    NUCLEI_VERSION        = NUCLEI_VERSION
    NUCLEI_SHA256         = NUCLEI_SHA256
    HTTPX_VERSION         = HTTPX_VERSION
    HTTPX_SHA256          = HTTPX_SHA256
    NUCLEI_TEMPLATES_REF  = NUCLEI_TEMPLATES_REF
    GIT_REVISION          = GIT_SHA
    CREATED               = CREATED
  }
  tags = ["${REGISTRY}/vv/scan-runner:${TAG}", "${REGISTRY}/vv/scan-runner:${GIT_SHA}"]
}

target "broadcast-worker" {
  inherits   = ["_common"]
  dockerfile = "docker/node-service.Dockerfile"
  args       = { APP = "broadcast-worker" }
  tags = ["${REGISTRY}/vv/broadcast-worker:${TAG}", "${REGISTRY}/vv/broadcast-worker:${GIT_SHA}"]
}

target "notify-worker" {
  inherits   = ["_common"]
  dockerfile = "docker/node-service.Dockerfile"
  args       = { APP = "notify-worker" }
  tags = ["${REGISTRY}/vv/notify-worker:${TAG}", "${REGISTRY}/vv/notify-worker:${GIT_SHA}"]
}

target "uamp-worker" {
  inherits   = ["_common"]
  dockerfile = "docker/node-service.Dockerfile"
  args       = { APP = "uamp-worker" }
  tags = ["${REGISTRY}/vv/uamp-worker:${TAG}", "${REGISTRY}/vv/uamp-worker:${GIT_SHA}"]
}

target "maintenance-worker" {
  inherits   = ["_common"]
  dockerfile = "docker/node-service.Dockerfile"
  args       = { APP = "maintenance-worker" }
  tags = ["${REGISTRY}/vv/maintenance-worker:${TAG}", "${REGISTRY}/vv/maintenance-worker:${GIT_SHA}"]
}

target "intelligence-engine" {
  inherits   = ["_common"]
  dockerfile = "apps/intelligence-engine/Dockerfile"
  tags = ["${REGISTRY}/vv/intelligence-engine:${TAG}", "${REGISTRY}/vv/intelligence-engine:${GIT_SHA}"]
}
