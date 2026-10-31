import fs from 'node:fs';
import assert from 'node:assert/strict';
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const doctor = fs.readFileSync('scripts/doctor.mjs', 'utf8');
const installer = fs.readFileSync('scripts/install-dependencies-resilient.mjs', 'utf8');
const release = fs.readFileSync('scripts/verify-release.mjs', 'utf8');
const checks = [
  ['declares the locked Vitest-compatible Node.js range', pkg.engines?.node === '^22.12.0 || ^24.0.0 || >=26.0.0'],
  ['has a read-only local doctor command', pkg.scripts?.doctor === 'node scripts/doctor.mjs' && /read-only; no network calls/.test(doctor)],
  ['doctor reports missing dependencies as blocked, not as a false test failure', /BLOCKED/.test(doctor) && /diagnostic, not a release gate/.test(doctor)],
  ['provides a separate dependency setup command', pkg.scripts?.['setup:deps'] === 'node scripts/install-dependencies-resilient.mjs'],
  ['dependency installer preserves package lock and uses npm ci', /call\(\['ci', '--no-audit'/.test(installer) && /package-lock\.json/.test(installer)],
  ['dependency installer has bounded retries', /maxTries = 2/.test(installer) && /i <= maxTries/.test(installer)],
  ['dependency installer supports Windows npm command shims', /const useShell = process\.platform === 'win32'/.test(installer)],
  ['installer only retries known transient network errors', /isTransientNpmError/.test(installer) && /isPermanentNpmError\(output\)/.test(installer)],
  ['installer immediately diagnoses likely permanent DNS and route failures', /shouldTryOnline/.test(installer) && /BLOCKED: npm registry cannot be reached/.test(installer)],
  ['release workflow runs offline gates before dependency gates', release.indexOf('Dependency-free safety and integration tests') < release.indexOf('if (!installed)')],
  ['release workflow explicitly reports full gates as blocked when dependencies are missing', /BLOCKED: Full typecheck, Vitest and production build were not run/.test(release)],
  ['has distinct local and release verification commands', typeof pkg.scripts?.['verify:local'] === 'string' && typeof pkg.scripts?.['verify:release'] === 'string'],
];
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(ok, name);
}
console.log(`Development workflow smoke test passed: ${checks.length}/${checks.length} assertions.`);
