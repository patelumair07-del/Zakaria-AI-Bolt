import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const workflow = await readFile(new URL("../.github/workflows/zakaria-ai-ci.yml", import.meta.url), "utf8");
const runner = await readFile(new URL("./test-postgres-migrations.sh", import.meta.url), "utf8");
const guard = await readFile(new URL("./assert-disposable-local-postgres.sh", import.meta.url), "utf8");
const sql = await readFile(new URL("./postgres-migration-smoke.sql", import.meta.url), "utf8");
const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const migrationNames = (await (await import("node:fs/promises")).readdir(new URL("../supabase/migrations/", import.meta.url))).filter(name => name.endsWith(".sql")).sort();
const migrations = await Promise.all(migrationNames.map(name => readFile(new URL(`../supabase/migrations/${name}`, import.meta.url), "utf8")));
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }

check("CI installs locked npm dependencies and runs Vitest, typecheck and production build", () => {
  assert.match(workflow, /npm run setup:deps/);
  assert.match(workflow, /npm test -- --reporter=dot/);
  assert.match(workflow, /npm run typecheck/);
  assert.match(workflow, /npm run build/);
});
check("CI includes a disposable PostgreSQL 16 migration job", () => {
  assert.match(workflow, /image: postgres:16/);
  assert.match(workflow, /scripts\/test-postgres-migrations\.sh/);
});
check("migration runner stops on SQL errors and applies migrations in lexical order", () => {
  assert.match(runner, /set -euo pipefail/);
  assert.match(runner, /psql -v ON_ERROR_STOP=1/);
  assert.match(runner, /for migration in supabase\/migrations\/\*\.sql/);
});
check("migration runner refuses to mutate a database without disposable-test opt-in and name guard", () => {
  assert.match(runner, /zakaria_assert_disposable_pg_env/);
  assert.match(guard, /ZAKARIA_ALLOW_DISPOSABLE_DB_TEST:-/);
  assert.match(guard, /must contain 'test' as a delimited word/);
  assert.match(guard, /return 2/);
  assert.match(workflow, /ZAKARIA_ALLOW_DISPOSABLE_DB_TEST: "1"/);
});
check("migration runner rejects remote database hosts even with the opt-in and a test-named database", () => {
  assert.match(runner, /zakaria_assert_disposable_pg_env/);
  assert.match(guard, /PGHOST is not a loopback host/);
  const result = spawnSync("bash", ["scripts/test-postgres-migrations.sh"], {
    cwd: new URL("..", import.meta.url),
    encoding: "utf8",
    env: { ...process.env, ZAKARIA_ALLOW_DISPOSABLE_DB_TEST: "1", PGHOST: "db.example.invalid", PGDATABASE: "zakaria_test" },
  });
  assert.equal(result.status, 2, result.stderr || result.stdout);
  assert.match(result.stderr, /not a loopback host/);
  assert.doesNotMatch(result.stdout + result.stderr, /Preparing minimal Supabase-compatible/);
});
check("migration runner still rejects non-test database names on loopback", () => {
  const result = spawnSync("bash", ["scripts/test-postgres-migrations.sh"], {
    cwd: new URL("..", import.meta.url),
    encoding: "utf8",
    env: { ...process.env, ZAKARIA_ALLOW_DISPOSABLE_DB_TEST: "1", PGHOST: "localhost", PGDATABASE: "production" },
  });
  assert.equal(result.status, 2, result.stderr || result.stdout);
  assert.match(result.stderr, /must contain 'test' as a delimited word/);
  assert.doesNotMatch(result.stdout + result.stderr, /Preparing minimal Supabase-compatible/);
});
check("database integration test accepts only the six age categories", () => {
  assert.match(sql, /age_category = 'kids'/);
  assert.match(sql, /age_category = 'elderly'/);
  assert.match(sql, /underage-unknown/);
  assert.match(sql, /database accepted an invalid age category/);
  assert.ok(migrations.some((migration) => /user_profiles_age_category_check/.test(migration)));
});
check("database integration test covers cross-user saved-conversation RLS isolation", () => {
  assert.match(sql, /SET LOCAL ROLE authenticated/);
  assert.match(sql, /attempted cross-user update/);
  assert.match(sql, /RLS isolation failed/);
});
check("database integration test covers cross-user profile read and update isolation", () => {
  assert.match(sql, /FROM public\.user_profiles/);
  assert.match(sql, /profile RLS isolation failed/);
  assert.match(sql, /attempted cross-user profile update/);
  assert.match(sql, /user A updated user B profile/);
});
check("database integration test exercises source validation and message-key allowlist", () => {
  assert.match(sql, /evil\.example/);
  assert.match(sql, /unexpected message field/);
  assert.match(sql, /unapproved Qur’an source URL/);
});
check("database integration test exercises raw-IP rejection and counter increments", () => {
  assert.match(sql, /increment_rate_limit\('203\.0\.113\.7'/);
  assert.match(sql, /first_count <> 1 OR second_count <> 2/);
});
check("migration files have SQL comment prologues and DO blocks declare local variables", () => {
  for (const migration of migrations) assert.match(migration, /^(?:\/\*|--)/);
  assert.doesNotMatch(sql, /DO \$\$\s*(?:visible_count|updated_count|first_count|second_count|bucket)\s+(?:integer|bigint)/i);
  assert.match(sql, /DO \$\$\s*DECLARE\s+visible_count integer/i);
  assert.match(sql, /DO \$\$\s*DECLARE\s+rejected boolean/i);
});
check("community alerts migration enforces source verification, expiry, RLS and client read-only access", () => {
  const migration = migrations.find((item) => /community_alerts/.test(item));
  assert.ok(migration, "community alerts migration is present");
  assert.match(migration, /ENABLE ROW LEVEL SECURITY/);
  assert.match(migration, /source_verified_at IS NOT NULL/);
  assert.match(migration, /GRANT SELECT ON TABLE public\.community_alerts TO anon, authenticated/);
  assert.match(migration, /GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public\.community_alerts TO service_role/);
  assert.match(sql, /community alert visibility failed/);
  assert.match(sql, /anonymous user was able to insert a community alert/);
});
check("community alerts SQL tests cover draft, expired, future publication and future start states", () => {
  assert.match(sql, /Draft test notice/);
  assert.match(sql, /Expired test notice/);
  assert.match(sql, /Future publication test/);
  assert.match(sql, /Future start test/);
});
check("PostgreSQL test rolls back fixture data and is exposed as an npm script", () => {
  assert.match(sql, /ROLLBACK;/);
  assert.equal(packageJson.scripts["test:migrations:postgres"], "bash scripts/test-postgres-migrations.sh");
});

console.log(`\n${passed}/${passed} CI/PostgreSQL harness assertions passed.`);
