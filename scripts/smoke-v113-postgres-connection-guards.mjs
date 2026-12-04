/**
 * Verify that both destructive test entrypoints refuse unsafe libpq settings
 * BEFORE making a connection; then test their shared read-only identity guard.
 * No PostgreSQL server, migration, login token or network is required.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, chmodSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const bin = mkdtempSync(join(tmpdir(), 'zakaria-v113-pg-guard-'));
const record = join(bin, 'psql-called');
const stub = join(bin, 'psql');
writeFileSync(stub, '#!/usr/bin/env bash\nprintf "called\\n" >> "$ZAKARIA_PG_CALL_LOG"\nif [[ "${FAKE_DB_FAIL:-}" = 1 ]]; then exit 1; fi\nprintf "%s\\n" "${FAKE_DB_IDENTITY:-zakaria_test|127.0.0.1}"\n');
chmodSync(stub, 0o755);
const cleanBase = {
  PATH: bin + ':' + process.env.PATH,
  HOME: process.env.HOME || '/tmp',
  ZAKARIA_PG_CALL_LOG: record,
  ZAKARIA_ALLOW_DISPOSABLE_DB_TEST: '1',
  PGHOST: 'localhost', PGPORT: '5432', PGUSER: 'postgres', PGDATABASE: 'zakaria_test',
};
let count = 0;
function run(script, additions = {}) {
  return spawnSync('bash', [script], {
    cwd: root, encoding: 'utf8', timeout: 4500, env: { ...cleanBase, ...additions },
  });
}
const invalid = [
  [{ ZAKARIA_ALLOW_DISPOSABLE_DB_TEST: '0' }, /opt-in/],
  [{ PGHOST: 'db.remote.invalid' }, /loopback host/],
  [{ PGHOSTADDR: '203.0.113.17' }, /PGHOSTADDR/],
  [{ PGHOSTADDR: '127.0.0.1' }, /PGHOSTADDR/],
  [{ PGSERVICE: 'prod' }, /PGSERVICE/],
  [{ PGSERVICEFILE: '/tmp/service.conf' }, /PGSERVICE/],
  [{ PGDATABASE: 'postgresql://someone:topsecret@remote.invalid/prod_test' }, /plain database name/],
  [{ PGDATABASE: 'host=remote.invalid dbname=prod_test' }, /plain database name/],
  [{ PGDATABASE: 'contest' }, /delimited word/],
  [{ PGDATABASE: 'production' }, /delimited word/],
  [{ PGDATABASE: 'prod_test;DELETE ALL' }, /plain database name/],
  [{ PGPORT: '0' }, /numeric TCP port/],
  [{ PGPORT: '65536' }, /numeric TCP port/],
  [{ PGPORT: '5432,5433' }, /numeric TCP port/],
  [{ PGPORT: 'not-a-port' }, /numeric TCP port/],
];
try {
  for (const script of ['scripts/test-postgres-migrations.sh', 'scripts/test-saved-chat-quota-race.sh']) {
    for (const [overrides, expected] of invalid) {
      const result = run(script, overrides);
      assert.equal(result.status, 2, `${script}: expected exit 2: ${result.stderr}`);
      assert.match(result.stderr, expected);
      assert.doesNotMatch(result.stdout + result.stderr, /Preparing minimal Supabase-compatible/);
      assert.equal(existsSync(record), false, `psql invoked before refusal by ${script}`);
      assert.doesNotMatch(result.stderr, /topsecret/);
      count++;
    }
  }
  const helper = 'source scripts/assert-disposable-local-postgres.sh; zakaria_assert_disposable_pg_env && zakaria_confirm_disposable_pg_target';
  function guard(overrides) {
    return spawnSync('bash', ['-c', helper], { cwd: root, encoding: 'utf8', timeout: 4500, env: { ...cleanBase, ...overrides } });
  }
  for (const [overrides, expected] of [
    [{ FAKE_DB_IDENTITY: 'prod_test|127.0.0.1' }, /does not match/],
    [{ FAKE_DB_IDENTITY: 'zakaria_test|203.0.113.9' }, /does not match/],
    [{ FAKE_DB_IDENTITY: 'zakaria_test|192.168.1.3' }, /does not match/],
    [{ FAKE_DB_IDENTITY: 'zakaria_test|172.32.0.2' }, /does not match/],
    [{ FAKE_DB_IDENTITY: 'zakaria_test|172.15.0.2' }, /does not match/],
    [{ FAKE_DB_IDENTITY: 'zakaria_test|172.17.999.2' }, /does not match/],
    [{ FAKE_DB_IDENTITY: 'zakaria_test|172.17.0.2' }, /does not match/],
    [{ FAKE_DB_IDENTITY: 'zakaria_test|172.31.12.3' }, /does not match/],
    [{ FAKE_DB_IDENTITY: '' , FAKE_DB_FAIL: '1' }, /unable to verify/],
  ]) {
    const result = guard(overrides);
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, expected);
    count++;
  }
  for (const identity of ['zakaria_test|127.0.0.1', 'zakaria_test|::1', 'zakaria_test|local-socket']) {
    const result = guard({ FAKE_DB_IDENTITY: identity });
    assert.equal(result.status, 0, result.stderr);
    count++;
  }
  // Identity check MUST use -X to disable arbitrary .psqlrc commands.
  const helperText = readFileSync(join(root, 'scripts/assert-disposable-local-postgres.sh'), 'utf8');
  assert.match(helperText, /psql -X -A -t -v ON_ERROR_STOP=1/);
  count++;
  const first = readFileSync(join(root, 'scripts/test-postgres-migrations.sh'), 'utf8');
  const second = readFileSync(join(root, 'scripts/test-saved-chat-quota-race.sh'), 'utf8');
  assert.match(first, /source .*assert-disposable-local-postgres/);
  assert.match(second, /source .*assert-disposable-local-postgres/);
  count++;
  assert.match(first, /psql -v ON_ERROR_STOP=1 -X/);
  assert.match(second, /psql -X -q/);
  count++;
  console.log(`v113 destructive PostgreSQL test target: ${count}/${count} checks passed (mock only, no database connected).`);
} finally {
  rmSync(bin, { recursive: true, force: true });
}
