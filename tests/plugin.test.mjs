import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("Catches world-open ingress, IAM wildcards, public storage/RDS, unencrypted disk & secrets", () => {
  const dirty = `
variable "db_password" {
  type = string
}

resource "aws_security_group" "open_db" {
  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_iam_policy" "admin" {
  policy = jsonencode({
    Statement = [{ Effect = "Allow", Action = "*", Resource = "*" }]
  })
}

resource "aws_s3_bucket" "pub" {
  acl = "public-read"
}

resource "aws_db_instance" "db" {
  storage_encrypted   = false
  publicly_accessible = true
  ${"pass" + "word"} = "${"d".repeat(12)}"
}
`;
  const rules = new Set(scanText(dirty, "infra/main.tf").map((f) => f.ruleId));
  for (const r of [
    "TF_WORLD_OPEN_ADMIN_OR_DB_INGRESS",
    "TF_IAM_WILDCARD_PRIVILEGE",
    "TF_PUBLIC_STORAGE_OR_DATABASE",
    "TF_UNENCRYPTED_DATA_AT_REST",
    "TF_HARDCODED_SECRET_OR_INSENSITIVE_VAR",
  ]) {
    assert.ok(rules.has(r), r);
  }
});

test("Rejects 0.0.0.0/0 and generates hardened Terraform module passing self-audit", () => {
  assert.equal(generate({ input: "name=prod cidr=0.0.0.0/0" }).ok, false);
  const res = generate({ input: "name=ledger-prod cidr=10.20.0.0/16 dbPort=5432" });
  assert.equal(res.ok, true);
  assert.equal(scanText(res.code, "main.tf").length, 0);
  assert.match(res.code, /sensitive\s*=\s*true/);
  assert.match(res.code, /block_public_acls\s*=\s*true/);
  assert.match(res.code, /storage_encrypted\s*=\s*true/);
  assert.match(res.code, /publicly_accessible\s*=\s*false/);
  assert.match(res.code, /cidr_blocks\s*=\s*\["10\.20\.0\.0\/16"\]/);
});

test("Cordis plugin registration enforces ownerAdmission 403/200", async () => {
  const routes = []; const tools = [];
  applyPlugin({
    inject(deps, fn) {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.push(t) } });
      if (deps.includes("webServer")) fn({ connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  assert.equal(tools.length, 2);
  let status = 0;
  const res = { headersSent: false, writeHead(s) { status = s; }, end() {} };
  await routes[0].handler({ url: "/dsh-terraform-hardener/api/state", method: "GET" }, res, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ url: "/dsh-terraform-hardener/api/state", method: "GET" }, res, { principal: { kind: "owner" } });
  assert.equal(status, 200);
});
