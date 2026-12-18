/**
 * Zero-dependency hardened AWS Terraform HCL module generator.
 */
function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function generate({ input = "" } = {}) {
  const kv = parseKv(input);
  const name = kv.name || "app-prod";
  const cidr = kv.cidr || "";
  const dbPort = Number(kv.dbPort || 5432);

  if (!/^[a-z][a-z0-9-]{1,40}$/.test(name)) {
    return { ok: false, error: "Invalid module name: use lowercase letters, digits, and hyphens." };
  }
  if (!cidr || cidr === "0.0.0.0/0" || cidr === "::/0" || !/^\d{1,3}(?:\.\d{1,3}){3}\/(?:[89]|1\d|2\d|3[0-2])$/.test(cidr)) {
    return { ok: false, error: "Specify a private non-world-open IPv4 CIDR (e.g. 'cidr=10.20.0.0/16')." };
  }
  if (!Number.isInteger(dbPort) || dbPort < 1024 || dbPort > 65535) {
    return { ok: false, error: "dbPort must be an integer between 1024 and 65535." };
  }

  const tfName = name.replace(/-/g, "_");
  const code = `variable "db_password" {
  type        = string
  description = "Database master password injected from a secret store"
  sensitive   = true
}

resource "aws_s3_bucket" "${tfName}_artifacts" {
  bucket = "${name}-artifacts"
}

resource "aws_s3_bucket_public_access_block" "${tfName}_artifacts_block" {
  bucket                  = aws_s3_bucket.${tfName}_artifacts.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "${tfName}_artifacts_ver" {
  bucket = aws_s3_bucket.${tfName}_artifacts.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "${tfName}_artifacts_sse" {
  bucket = aws_s3_bucket.${tfName}_artifacts.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "aws:kms"
    }
  }
}

resource "aws_security_group" "${tfName}_db_sg" {
  name        = "${name}-db-sg"
  description = "Allow database traffic only from private VPC CIDR"

  ingress {
    from_port   = ${dbPort}
    to_port     = ${dbPort}
    protocol    = "tcp"
    cidr_blocks = ["${cidr}"]
  }
}

resource "aws_db_instance" "${tfName}_db" {
  identifier              = "${name}-postgres"
  engine                  = "postgres"
  instance_class          = "db.t4g.medium"
  allocated_storage       = 50
  storage_encrypted       = true
  publicly_accessible     = false
  port                    = ${dbPort}
  username                = "app_admin"
  password                = var.db_password
  vpc_security_group_ids  = [aws_security_group.${tfName}_db_sg.id]
  skip_final_snapshot     = false
  backup_retention_period = 7
}
`;
  return { ok: true, name, cidr, dbPort, code };
}
