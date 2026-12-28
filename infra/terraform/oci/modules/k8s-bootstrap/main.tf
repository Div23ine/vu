# Cluster bootstrap: ingress-nginx, external-secrets and the OCI ClusterSecretStore on OKE.

terraform {
  required_providers {
    kubernetes = {
      source                = "hashicorp/kubernetes"
      version               = "~> 2.30"
      configuration_aliases = [kubernetes.oke]
    }
    helm = {
      source                = "hashicorp/helm"
      version               = "~> 2.14"
      configuration_aliases = [helm.oke]
    }
    oci = {
      source  = "oracle/oci"
      version = "~> 10.1"
    }
  }
}

variable "name_prefix" { type = string }
variable "region" { type = string }
variable "vault_id" { type = string }
variable "registry_url" { type = string }
variable "ocir_username" { type = string }
variable "ocir_auth_token" {
  type      = string
  sensitive = true
}
variable "ingress_nginx_chart_version" { type = string }
variable "external_secrets_chart_version" { type = string }
variable "secret_ocids" { type = map(string) }

# --- namespaces ----------------------------------------------------------------

resource "kubernetes_namespace_v1" "vunvault" {
  provider = kubernetes.oke
  metadata {
    name   = "vunvault"
    labels = { "app.kubernetes.io/part-of" = var.name_prefix }
  }
}

resource "kubernetes_namespace_v1" "external_secrets" {
  provider = kubernetes.oke
  metadata {
    name = "external-secrets"
  }
}

# --- ingress-nginx (OKE) --------------------------------------------------------

resource "helm_release" "ingress_nginx" {
  provider = helm.oke

  name             = "ingress-nginx"
  repository       = "https://kubernetes.github.io/ingress-nginx"
  chart            = "ingress-nginx"
  version          = var.ingress_nginx_chart_version # pinned exact; no ranges
  namespace        = "ingress-nginx"
  create_namespace = true
  atomic           = true
  timeout          = 600

  values = [yamlencode({
    controller = {
      service = {
        type = "LoadBalancer"
        annotations = {
          # The OCI flexible LB the network-oke NSGs were built around.
          "oci.oraclecloud.com/load-balancer-type" = "lb"
          "oci-load-balancer-shape"                = "flexible"
          "oci-load-balancer-shape-flex-min"       = "10"
          "oci-load-balancer-shape-flex-max"       = "100"
        }
      }
      config = {
        # Behind the Cloudflare edge Worker (Task 99/101): trust its
        # X-Forwarded-For, and speak only modern TLS at the LB.
        use-forwarded-headers = "true"
        ssl-protocols         = "TLSv1.2 TLSv1.3"
      }
      resources = {
        requests = { cpu = "100m", memory = "128Mi" }
        limits   = { cpu = "1", memory = "512Mi" }
      }
    }
  })]
}

# --- external-secrets (OKE) + the OCI ClusterSecretStore ------------------------

resource "helm_release" "external_secrets" {
  provider = helm.oke

  name       = "external-secrets"
  repository = "https://charts.external-secrets.io"
  chart      = "external-secrets"
  version    = var.external_secrets_chart_version
  namespace  = "external-secrets"
  atomic     = true
  timeout    = 600

  values = [yamlencode({
    serviceAccount = {
      name = "external-secrets"
      annotations = {
        # Workload identity: ESO authenticates to OCI as its own service
        # account, scoped by IAM to the three TLS secrets — no API key.
        "oci.oraclecloud.com/workload-identity" = "enabled"
      }
    }
  })]

  depends_on = [kubernetes_namespace_v1.external_secrets]
}

resource "kubernetes_manifest" "cluster_secret_store" {
  provider = kubernetes.oke

  manifest = {
    apiVersion = "external-secrets.io/v1beta1"
    kind       = "ClusterSecretStore"
    metadata = {
      name = "oci-vault"
    }
    spec = {
      provider = {
        oracle = {
          region = var.region
          vault  = var.vault_id
          auth = {
            workload-identity = {}
          }
        }
      }
    }
  }

  depends_on = [helm_release.external_secrets]
}

# --- image-pull secrets ----------------------------------------------------------

resource "kubernetes_secret_v1" "ocir_pull_oke" {
  provider = kubernetes.oke

  metadata {
    name      = "ocir-pull"
    namespace = kubernetes_namespace_v1.vunvault.metadata[0].name
  }
  type = "kubernetes.io/dockerconfigjson"
  data = {
    ".dockerconfigjson" = jsonencode({
      auths = {
        (var.registry_url) = {
          username = var.ocir_username
          password = var.ocir_auth_token
        }
      }
    })
  }
}

