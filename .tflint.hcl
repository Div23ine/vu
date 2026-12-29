# TFLint (Task 98). CI runs `tflint --recursive` over infra/terraform; these
# plugins encode the platform's rules at lint level (the hard security rules
# live in scripts/verify-terraform.mjs, which needs no toolchain).
plugin "terraform" {
  enabled = true
  preset  = "recommended"
}

# No provider-specific plugin: the OCI ruleset the Task 98 config named
# (github.com/oracle/terraform-provider-oci) is the provider repository, not a
# tflint ruleset, and no released OCI ruleset exists. The hard OCI rules live
# in scripts/verify-terraform.mjs, which needs no toolchain.

rule "terraform_naming_convention" {
  enabled = true
}

rule "terraform_documented_variables" {
  enabled = false # the modules' variables carry descriptions where they decide policy
}
