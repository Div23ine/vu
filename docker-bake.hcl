// VUNVAULT image builds.
// Every base image is supplied by CI as a digest-pinned reference; there are no
// floating base-image defaults. Runtime secrets are injected by the deployer.

variable "REGISTRY" { default = "" }
variable "TAG" { default = "dev" }
variable "GIT_SHA" { default = "" }
variable "CREATED" { default = "" }
variable "NODE_BUILD_IMAGE" { default = "" }
variable "DISTROLESS_IMAGE" { default = "" }

group "default" {
  targets = [
    "api",
    "scan-worker",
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
  tags = ["\${REGISTRY}/vv/api:\${TAG}", "\${REGISTRY}/vv/api:\${GIT_SHA}"]
}

target "scan-worker" {
  inherits   = ["_common"]
  dockerfile = "docker/node-service.Dockerfile"
  args       = { APP = "api" }
  tags = ["\${REGISTRY}/vv/scan-worker:\${TAG}", "\${REGISTRY}/vv/scan-worker:\${GIT_SHA}"]
}

target "broadcast-worker" {
  inherits   = ["_common"]
  dockerfile = "docker/node-service.Dockerfile"
  args       = { APP = "broadcast-worker" }
  tags = ["\${REGISTRY}/vv/broadcast-worker:\${TAG}", "\${REGISTRY}/vv/broadcast-worker:\${GIT_SHA}"]
}

target "notify-worker" {
  inherits   = ["_common"]
  dockerfile = "docker/node-service.Dockerfile"
  args       = { APP = "notify-worker" }
  tags = ["\${REGISTRY}/vv/notify-worker:\${TAG}", "\${REGISTRY}/vv/notify-worker:\${GIT_SHA}"]
}

target "uamp-worker" {
  inherits   = ["_common"]
  dockerfile = "docker/node-service.Dockerfile"
  args       = { APP = "uamp-worker" }
  tags = ["\${REGISTRY}/vv/uamp-worker:\${TAG}", "\${REGISTRY}/vv/uamp-worker:\${GIT_SHA}"]
}

target "maintenance-worker" {
  inherits   = ["_common"]
  dockerfile = "docker/node-service.Dockerfile"
  args       = { APP = "maintenance-worker" }
  tags = ["\${REGISTRY}/vv/maintenance-worker:\${TAG}", "\${REGISTRY}/vv/maintenance-worker:\${GIT_SHA}"]
}

target "intelligence-engine" {
  inherits   = ["_common"]
  dockerfile = "apps/intelligence-engine/Dockerfile"
  tags = ["\${REGISTRY}/vv/intelligence-engine:\${TAG}", "\${REGISTRY}/vv/intelligence-engine:\${GIT_SHA}"]
}
