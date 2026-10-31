/** Guard the release verifier against mistaking partial dependency trees for a ready build. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
const verifier = await readFile(new URL('./verify-release.mjs', import.meta.url), 'utf8');
const workflow = await readFile(new URL('../.github/workflows/zakaria-ai-ci.yml', import.meta.url), 'utf8').catch(async () => {
  const { readdir } = await import('node:fs/promises');
  const entries = await readdir(new URL('../.github/workflows/', import.meta.url));
  const file = entries.find((name) => name.endsWith('.yml') || name.endsWith('.yaml'));
  assert.ok(file, 'CI workflow file exists');
  return readFile(new URL(`../.github/workflows/${file}`, import.meta.url), 'utf8');
});
const migrationGuard = await readFile(new URL('./assert-disposable-local-postgres.sh', import.meta.url), 'utf8');
const migrationRunner = await readFile(new URL('./test-postgres-migrations.sh', import.meta.url), 'utf8');
const migrationPath = new URL('./test-postgres-migrations.sh', import.meta.url).pathname;
let checks = 0;
function check(label, fn) { fn(); checks++; console.log(`PASS ${label}`); }
check('release verifier checks actual dependency entrypoints', () => {
  assert.match(verifier, /requiredEntrypoints/);
  assert.match(verifier, /typescript', 'bin\/tsc/);
  assert.match(verifier, /vitest', 'vitest\.mjs/);
  assert.match(verifier, /vite', 'bin\/vite\.js/);
});
check('partial dependency trees are explicitly reported as blocked', () => {
  assert.match(verifier, /required dependency entrypoints are missing/);
  assert.match(verifier, /Missing entrypoints:/);
});
check('CI installs from the lockfile before running full gates', () => {
  assert.match(workflow, /npm run setup:deps/);
  assert.match(workflow, /npm test/);
  assert.match(workflow, /npm run typecheck/);
  assert.match(workflow, /npm run build/);
});
check('PostgreSQL test runner requires explicit disposable-database opt-in', () => {
  assert.match(migrationGuard, /ZAKARIA_ALLOW_DISPOSABLE_DB_TEST/);
  assert.match(migrationGuard, /ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1 required/);
});
check('PostgreSQL test runner refuses remote hosts before connecting', () => {
  assert.match(migrationGuard, /PGHOST is not a loopback host/);
  assert.ok(migrationRunner.indexOf('zakaria_assert_disposable_pg_env') < migrationRunner.indexOf('psql -v ON_ERROR_STOP=1 -X <<'));
});
check('remote PostgreSQL target is refused at runtime before psql is invoked', () => {
  const result = spawnSync('bash', [migrationPath], {
    encoding: 'utf8',
    env: { ...process.env, PGHOST: 'remote.example.invalid', PGDATABASE: 'zakaria_test', ZAKARIA_ALLOW_DISPOSABLE_DB_TEST: '1' },
    timeout: 5000,
  });
  assert.equal(result.status, 2);
  assert.match(`${result.stdout}\n${result.stderr}`, /not a loopback host/);
  assert.doesNotMatch(`${result.stdout}\n${result.stderr}`, /Preparing minimal Supabase-compatible/);
});
check('migration runner refuses to run without explicit disposable-database opt-in', () => {
  const env = { ...process.env, PGHOST: 'localhost', PGDATABASE: 'zakaria_test' };
  delete env.ZAKARIA_ALLOW_DISPOSABLE_DB_TEST;
  const result = spawnSync('bash', [migrationPath], { encoding: 'utf8', env, timeout: 5000 });
  assert.equal(result.status, 2);
  assert.match(`${result.stdout}\n${result.stderr}`, /ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1 required/);
  assert.doesNotMatch(`${result.stdout}\n${result.stderr}`, /Preparing minimal Supabase-compatible/);
});
console.log(`Release gate integrity smoke test: ${checks}/${checks} assertions passed.`);
