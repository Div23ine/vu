# `infra/terraform/oci` — Oracle Cloud stack

OKE hosts the Vunvault API and workers. This stack also provisions OCI Vault,
OCIR, least-privilege workload IAM, and a bastion for private OKE API access.
Cloudflare is managed by the separate edge stack.

## Layout

| Path | What it owns |
| --- | --- |
| `modules/network-oke` | OKE VCN, private API endpoint, private nodes, public load-balancer subnet and bastion subnet |
| `modules/oke` | OKE cluster, private endpoint, node pool and workload identity |
| `modules/vault` | OCI Vault and application secret references; operators set real values out-of-band |
| `modules/registry` | Private immutable OCIR repositories |
| `modules/iam` | OKE workload identity and deployment policies |
| `modules/bastion` | Bastion access to the private OKE API |
| `modules/k8s-bootstrap` | ingress-nginx, external-secrets, OCI ClusterSecretStore and OCIR pull secret |

## Operating it

```sh
terraform init -backend-config=bucket=<state-bucket> -backend-config=key=oci/<env>/terraform.tfstate \
  -backend-config=endpoint=https://<namespace>.compat.objectstorage.<region>.oraclecloud.com
terraform plan -var-file=<environment>.tfvars
```

First boot: apply the infrastructure, fetch the OKE kubeconfig through the
bastion port-forward, export the OKE kubeconfig variables as `TF_VAR_*`, then
apply the complete stack.

## Read this before you touch state

Terraform state may contain the OCIR auth token and other sensitive deployment
values. The backend bucket must be private, versioned and encrypted with a
customer-managed key. Never print or copy state into terminal recordings, CI
logs or tickets.

The removed scan-controller and isolated scan-cluster resources are no longer
declared here. A Terraform plan against a state that still contains those
resources will propose destroying them; review that plan before applying it.
