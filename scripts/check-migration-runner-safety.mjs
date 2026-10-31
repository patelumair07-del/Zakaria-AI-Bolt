import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
const cases = [
  [{}, 'REFUSED'],
  [{ ZAKARIA_ALLOW_DISPOSABLE_DB_TEST: '1', PGHOST: 'db.example.org', PGDATABASE: 'zakaria_test' }, 'not a loopback'],
  [{ ZAKARIA_ALLOW_DISPOSABLE_DB_TEST: '1', PGHOST: 'localhost', PGDATABASE: 'production' }, 'must contain'],
  [{ ZAKARIA_ALLOW_DISPOSABLE_DB_TEST: '1', PGHOST: 'localhost', PGDATABASE: 'contest' }, 'must contain'],
];
for (const [env, expected] of cases) {
  const result = spawnSync('bash', ['scripts/test-postgres-migrations.sh'], {
    cwd: process.cwd(), encoding: 'utf8',
    env: { ...process.env, PGHOST: 'localhost', PGDATABASE: 'zakaria_test', ZAKARIA_ALLOW_DISPOSABLE_DB_TEST: '', ...env }
  });
  assert.equal(result.status, 2, `expected safe refusal: ${JSON.stringify(env)}`);
  assert.match(result.stderr, new RegExp(expected));
}
console.log('PASS: 4/4 disposable database safety refusals');
