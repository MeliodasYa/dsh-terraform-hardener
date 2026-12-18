/**
 * Terraform / OpenTofu HCL security scanner (zero dependencies).
 */
import path from "node:path";

const EXTS = new Set([".tf", ".tfvars", ".hcl"]);

export function isEligibleFile(filePath) {
  return EXTS.has(path.extname(String(filePath || "").toLowerCase()));
}

function codeLines(text) {
  let src = String(text || "").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => line.replace(/(^|\s)(?:#|\/\/).*$/, "$1"));
}

export function scanText(rawText, fileLabel = "infra/main.tf") {
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };
  const win = (a, b) => lines.slice(Math.max(0, a), Math.min(lines.length, b + 1)).join("\n");

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;

    // 1. TF_WORLD_OPEN_ADMIN_OR_DB_INGRESS
    const openM = /0\.0\.0\.0\/0|::\/0/.exec(code);
    if (openM) {
      const w = win(i - 8, i + 8);
      const isIngress = /\b(?:ingress|security_group_ingress|source_ranges|inbound)\b/.test(w);
      const riskyPort = /\b(?:from_port|to_port|ports?)\s*=\s*[\[\s"']*(?:0|22|3389|3306|5432|6379|27017|9200)\b|\bprotocol\s*=\s*["']-1["']/.test(w);
      if (isIngress && riskyPort) {
        push("TF_WORLD_OPEN_ADMIN_OR_DB_INGRESS", "CRITICAL", i, openM.index,
          "Security rule opens admin/database ports or all traffic directly to `0.0.0.0/0` or `::/0`.",
          "Restrict ingress `cidr_blocks` to private VPC/bastion CIDRs and non-zero port ranges.");
      }
    }

    // 2. TF_IAM_WILDCARD_PRIVILEGE
    const iamM = /(?:Action|actions)\s*[:=]\s*(?:\[\s*)?["']\*["']|(?:Resource|resources)\s*[:=]\s*(?:\[\s*)?["']\*["']/.exec(code);
    if (iamM) {
      push("TF_IAM_WILDCARD_PRIVILEGE", "CRITICAL", i, iamM.index,
        "IAM policy grants wildcard `*` actions or resources, violating least-privilege isolation.",
        "Scope IAM actions to exact service verbs and explicit resource ARNs.");
    }

    // 3. TF_PUBLIC_STORAGE_OR_DATABASE
    const pubM = /\bacl\s*=\s*["']public-read(?:-write)?["']|\b(?:block_public_acls|block_public_policy|ignore_public_acls|restrict_public_buckets)\s*=\s*false\b|\bpublicly_accessible\s*=\s*true\b|["'](?:allUsers|allAuthenticatedUsers)["']/.exec(code);
    if (pubM) {
      push("TF_PUBLIC_STORAGE_OR_DATABASE", "CRITICAL", i, pubM.index,
        "Storage bucket or database resource allows public access (`public-read`, disabled public access block, or `publicly_accessible = true`).",
        "Set all `aws_s3_bucket_public_access_block` flags to `true` and `publicly_accessible = false`.");
    }

    // 4. TF_UNENCRYPTED_DATA_AT_REST
    const encM = /\b(?:storage_encrypted|encrypted)\s*=\s*false\b/.exec(code);
    if (encM) {
      push("TF_UNENCRYPTED_DATA_AT_REST", "HIGH", i, encM.index,
        "Storage volume or database disables encryption at rest (`encrypted = false`).",
        "Enable encryption (`storage_encrypted = true` / KMS server-side encryption).");
    }

    // 5. TF_HARDCODED_SECRET_OR_INSENSITIVE_VAR
    const secM = /\b(?:secret_key|access_key|master_password|db_password|password)\s*=\s*["'][^$"'\n]{4,}["']/.exec(code);
    if (secM && !/\$\{|\bvar\./.test(code)) {
      push("TF_HARDCODED_SECRET_OR_INSENSITIVE_VAR", "HIGH", i, secM.index,
        "Hardcoded credential literal committed directly inside Terraform configuration.",
        "Inject secrets via `var.<name>` backed by `sensitive = true` or a managed secrets manager.");
    } else {
      const varM = /^\s*variable\s+"[^"]*(?:password|secret|token|api_key)[^"]*"\s*\{/.exec(code);
      if (varM) {
        let block = code;
        let depth = (code.match(/\{/g) || []).length - (code.match(/\}/g) || []).length;
        for (let j = i + 1; j < Math.min(lines.length, i + 18) && depth > 0; j += 1) {
          block += "\n" + lines[j];
          depth += (lines[j].match(/\{/g) || []).length - (lines[j].match(/\}/g) || []).length;
        }
        if (!/\bsensitive\s*=\s*true\b/.test(block)) {
          push("TF_HARDCODED_SECRET_OR_INSENSITIVE_VAR", "HIGH", i, varM.index,
            "Secret Terraform variable omits `sensitive = true`, exposing plaintext values in plan/apply logs.",
            "Add `sensitive = true` to every password, token, and secret variable block.");
        }
      }
    }
  }

  return findings;
}
