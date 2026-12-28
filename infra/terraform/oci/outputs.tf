output "oke_cluster_id" {
  description = "OKE cluster the API and workers run on."
  value       = module.oke.cluster_id
}

output "oke_private_endpoint" {
  description = "Private Kubernetes API endpoint — bastion port-forward only."
  value       = module.oke.cluster_endpoint
}

output "vault_id" {
  description = "OCI Vault holding every application secret."
  value       = module.vault.vault_id
}

output "secret_ocids" {
  description = "Map of secret name to OCID. OCIDs are identifiers, not secrets."
  value       = module.vault.secret_ocids
}

output "registry_url" {
  description = "OCIR registry path the images are pushed to."
  value       = module.registry.registry_url
}

output "bastion_oke_id" {
  description = "Bastion in front of the OKE API endpoint."
  value       = module.bastion.oke_bastion_id
}

