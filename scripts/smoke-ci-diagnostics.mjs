import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/zakaria-ai-ci.yml'), 'utf8');
const diagnostics = fs.readFileSync(path.join(root, 'scripts/diagnose-blockers.mjs'), 'utf8');
let checks = 0;
function check(label, fn) { fn(); checks++; console.log(`PASS ${label}`); }
check('locked TypeScript is installed before VM Edge transpile suite and TS syntax scan', () => {
  assert.ok(workflow.indexOf('run: npm run verify:offline') > workflow.indexOf('run: npm run setup:deps'));
  assert.ok(workflow.indexOf('run: npm run syntax:scan') > workflow.indexOf('run: npm run setup:deps')); // Syntax scanner requires TypeScript, which clean runners lack before npm ci
});
check('CI uploads diagnostic artifacts even after app gate failures', () => {
  assert.match(workflow, /Collect safe diagnostics\s+if: always\(\)/);
  assert.match(workflow, /uses: actions\/upload-artifact@v4/);
  assert.match(workflow, /retention-days: 14/);
});
check('app and database jobs use distinct diagnostic artifact names', () => {
  assert.match(workflow, /name: zakaria-ai-app-diagnostics/);
  assert.match(workflow, /name: zakaria-ai-database-diagnostics/);
});
check('diagnostic collector does not dump process environment or secret values', () => {
  assert.doesNotMatch(diagnostics, /console\.log\(process\.env/);
  assert.doesNotMatch(diagnostics, /Object\.entries\(process\.env\)/);
  assert.match(diagnostics, /excludes environment variables, credentials/);
});
check('network probing is opt-in and bounded', () => {
  assert.match(diagnostics, /process\.argv\.includes\('--network'\)/);
  assert.match(diagnostics, /--fetch-timeout=5000/);
  assert.match(diagnostics, /--fetch-retries=0/);
});
check('diagnostic report records required dependency entrypoint availability', () => {
  assert.match(diagnostics, /typescript/);
  assert.match(diagnostics, /vitest/);
  assert.match(diagnostics, /vite/);
  assert.match(diagnostics, /Dependency entrypoint/);
});
check('registry errors are reduced to a safe network error code', () => {
  assert.match(diagnostics, /networkCode/);
  assert.match(diagnostics, /EAI_AGAIN/);
  assert.doesNotMatch(diagnostics, /process\.env\s*\)/);
});
check('collector runs locally and clearly states diagnostics are not a release pass', () => {
  const result = spawnSync(process.execPath, ['scripts/diagnose-blockers.mjs'], { cwd: root, encoding: 'utf8', timeout: 15000 });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Current verification state/);
  assert.match(result.stdout, /do not run or imply a passing typecheck/);
});
console.log(`CI diagnostics smoke test: ${checks}/${checks} assertions passed.`);
