# dsh-terraform-hardener

Zero-token Terraform & OpenTofu HCL security auditor: flags 0.0.0.0/0 admin/DB ingress rules, IAM Action/Resource wildcard privileges, public S3/RDS/bucket exposure, unencrypted storage flags, and hardcoded credentials or non-sensitive secret variables, plus a hardened Terraform module generator.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `terraform_hardener_scan`: Scan .tf/.tfvars/.hcl Terraform files for world-open ingress, IAM * wildcards, public storage/databases, unencrypted disks, and hardcoded secrets or unsensitive variables.
- `terraform_hardener_generate_module`: Generate a hardened Terraform module (private KMS-encrypted S3 with public access block, CIDR-scoped SG, sensitive DB variable, private encrypted RDS) from 'name=ledger-prod cidr=10.20.0.0/16 dbPort=5432'.

## Develop

```bash
npm run check
```

## License

MIT
