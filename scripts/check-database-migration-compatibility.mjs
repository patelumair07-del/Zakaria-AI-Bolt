import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const migrationPath = new URL("../supabase/migrations/20261024170000_privacy_harden_rate_limit_identifiers.sql", import.meta.url);
const runnerPath = new URL("../scripts/test-postgres-migrations.sh", import.meta.url);
const migration = await readFile(migrationPath, "utf8");
const runner = await readFile(runnerPath, "utf8");

const checks = [
  {
    name: "IP-HMAC identifiers are accepted",
    pass: /\^ip-hmac-v1:\[0-9a-f\]\{64\}\$/.test(migration),
    detail: "The migration currently accepts the IP-HMAC identifier format.",
  },
  {
    name: "account-HMAC identifiers are accepted",
    pass: /account-hmac-v1/.test(migration),
    detail: "The live development RPC accepts account-HMAC identifiers, but this repository migration does not.",
  },
  {
    name: "stale-row cleanup is bounded",
    pass: /ctid\s+IN\s*\([\s\S]{0,500}?LIMIT\s+500/i.test(migration),
    detail: "The live development RPC removes at most 500 stale rows per invocation; this migration uses an unbounded DELETE.",
  },
  {
    name: "migration test runner has an explicit compatibility gate",
    pass: /account-hmac-v1/.test(runner) && /migration.*compatib/i.test(runner),
    detail: "The PostgreSQL migration runner applies all SQL files in lexical order without checking the deployed account-HMAC contract.",
  },
];

console.log("Zakaria AI database migration compatibility audit");
console.log("Scope: static source inspection only; no database connection or SQL execution.");
let blocked = false;
for (const check of checks) {
  console.log(`${check.pass ? "PASS" : "BLOCK"} ${check.name}`);
  if (!check.pass) {
    blocked = true;
    console.log(`  ${check.detail}`);
  }
}

if (blocked) {
  console.error("\nBLOCKED: the current migration set is not safe to replay against the inspected development baseline.");
  process.exitCode = 1;
} else {
  console.log("\nPASS: required rate-limit migration compatibility safeguards are present.");
}
