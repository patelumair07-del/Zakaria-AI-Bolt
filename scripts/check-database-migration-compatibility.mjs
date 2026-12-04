import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migrationPath = new URL("../supabase/migrations/20261024170000_privacy_harden_rate_limit_identifiers.sql", import.meta.url);
const runnerPath = new URL("../scripts/test-postgres-migrations.sh", import.meta.url);
const migration = await readFile(migrationPath, "utf8");
const runner = await readFile(runnerPath, "utf8");

const checks = [
  {
    name: "IP-HMAC identifiers are accepted",
    pass: /\^\(ip\|account\)-hmac-v1:\[0-9a-f\]\{64\}\$/.test(migration),
    detail: "The migration must retain the network-origin HMAC namespace.",
  },
  {
    name: "account-HMAC identifiers are accepted",
    pass: /account-hmac-v1/.test(migration) && /\^\(ip\|account\)-hmac-v1/.test(migration),
    detail: "The deployed Edge Function and RPC use account-HMAC identifiers; dropping this namespace breaks authenticated chat rate limiting.",
  },
  {
    name: "legacy cleanup preserves valid HMAC namespaces",
    pass: /DELETE FROM public\.rate_limit_windows\s+WHERE identifier !~ '\^\(ip\|account\)-hmac-v1:\[0-9a-f\]\{64\}\$'/.test(migration),
    detail: "The migration must remove malformed/raw identifiers without deleting valid account-HMAC rows.",
  },
  {
    name: "stale-row cleanup is bounded to 500 rows",
    pass: /WITH stale_rows AS \([\s\S]*?ORDER BY window_start[\s\S]*?LIMIT 500[\s\S]*?DELETE FROM public\.rate_limit_windows AS target/i.test(migration),
    detail: "Unbounded cleanup can create avoidable write spikes; preserve the deployed 500-row batch limit.",
  },
  {
    name: "migration runner executes compatibility gate before SQL writes",
    pass: runner.indexOf("node scripts/check-database-migration-compatibility.mjs") >= 0
      && runner.indexOf("node scripts/check-database-migration-compatibility.mjs") < runner.indexOf("psql -v ON_ERROR_STOP=1 -X <<'SQL'"),
    detail: "The runner must stop before creating roles or applying migrations when the static contract check fails.",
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
  console.error("\nBLOCKED: the migration set is not compatible with the inspected live rate-limit contract.");
  process.exitCode = 1;
} else {
  console.log("\nPASS: required rate-limit migration compatibility safeguards are present.");
}
