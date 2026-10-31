import assert from 'node:assert/strict';
import fs from 'node:fs';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
const doctor = fs.readFileSync('scripts/doctor.mjs', 'utf8');
const installer = fs.readFileSync('scripts/install-dependencies-resilient.mjs', 'utf8');
const envExample = fs.readFileSync('.env.example', 'utf8');
const workflow = fs.readFileSync('.github/workflows/zakaria-ai-ci.yml', 'utf8');
const checks = [
  ['package manifest excludes unsupported Node 23/25 releases', pkg.engines?.node === '^22.12.0 || ^24.0.0 || >=26.0.0'],
  ['lockfile root engine matches package manifest', lock.packages?.['']?.engines?.node === pkg.engines.node],
  ['locked Vitest version is recorded', lock.packages?.['node_modules/vitest']?.version === '5.0.4'],
  ['doctor checks the supported Node engine range', /nodeSupported/.test(doctor) && /22\.12\+/.test(doctor)],
  ['installer checks the supported Node engine range', /isSupportedNode\(process\.versions\.node\)/.test(installer) && /Supported Node versions are 22\.12\+/.test(installer)],
  ['installer does not retry permanent DNS failures', /isPermanentNpmError/.test(installer) && /ENOTFOUND/.test(installer) && /!isTransientNpmError\(output\)/.test(installer)],
  ['installer reports registry/network blocks distinctly', /BLOCKED: npm registry cannot be reached/.test(installer)],
  ['installer preflights the registry when npm cache is empty', /\['cache', 'ls'\]/.test(installer) && /probeRegistryHost\(\)/.test(installer) && !/\['ping',/.test(installer)],
  ['registry preflight has bounded timeouts and zero internal retries', /setTimeout\(\(\) => resolve\(false\), 4000\)/.test(installer) && /fetch-retries=0/.test(installer) && /140_000/.test(installer)],
  ['installer keeps retries bounded for transient failures', /maxTries = 2/.test(installer)],
  ['.env.example lists required server-side AI and Hadith settings', /ZAKARIA_AI_PROVIDER_KEY=/m.test(envExample) && /ZAKARIA_AI_MODEL=/m.test(envExample) && /SUNNAH_COM_API_KEY=/m.test(envExample)],
  ['.env.example documents proxy trust and safeguarding release gates', /ZAKARIA_TRUST_PROXY_IP_HEADERS=false/m.test(envExample) && /ZAKARIA_AI_SAFEGUARDING_CLASSIFIER_ENABLED=false/m.test(envExample)],
  ['.env.example does not expose server secrets through VITE_ names', !/^VITE_(?:ZAKARIA_AI_PROVIDER_KEY|ZAKARIA_AI_MODEL|SUNNAH_COM_API_KEY|SUPABASE_SERVICE_ROLE_KEY)=/m.test(envExample)],
  ['CI uses the resilient dependency installer', /npm run setup:deps/.test(workflow)],
  ['CI runs on Node 22.16-compatible Node 22 line', /node-version: 22/.test(workflow)],
];
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(ok, name);
}
console.log(`Environment constraint smoke test passed: ${checks.length}/${checks.length} assertions.`);
