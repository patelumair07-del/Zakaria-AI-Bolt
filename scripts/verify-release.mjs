/** Run fast offline gates first, then full gates only when dependencies are installed. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const run = (label, args) => {
  console.log(`\n===== ${label} =====`);
  const r = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit', timeout: 240_000 });
  return !r.error && r.status === 0;
};
let failed = false;
for (const [label, args] of [
  ['Dependency-free safety and integration tests', ['scripts/verify-offline.mjs']],
  ['Heuristic secret scan', ['scripts/scan-handoff-secrets.mjs']],
]) if (!run(label, args)) failed = true;
// Check the actual entrypoints we invoke, not merely package directories or package.json files.
// Partial/corrupt node_modules trees must stay BLOCKED rather than being misreported as installed.
const requiredEntrypoints = [
  ['typescript', 'bin/tsc'],
  ['vitest', 'vitest.mjs'],
  ['vite', 'bin/vite.js'],
];
const missingEntrypoints = requiredEntrypoints
  .filter(([pkg, entry]) => !fs.existsSync(path.join(root, 'node_modules', pkg, entry)))
  .map(([pkg, entry]) => `${pkg}/${entry}`);
const installed = missingEntrypoints.length === 0;
if (!installed) {
  console.error('\nBLOCKED: Full typecheck, Vitest and production build were not run because required dependency entrypoints are missing.');
  console.error(`Missing entrypoints: ${missingEntrypoints.join(', ')}`);
  console.error('Run npm run setup:deps on a network-enabled machine, then rerun npm run verify:release.');
  console.error('Offline gates above are valid results, but they do not replace the blocked release gates.');
  process.exitCode = 2;
} else {
  for (const [label, args] of [
    ['TypeScript/TSX syntax scan', ['scripts/syntax-scan.mjs']],
    ['Semantic TypeScript check', ['node_modules/typescript/bin/tsc', '-b', '--noEmit']],
    ['Vitest suite', ['node_modules/vitest/vitest.mjs', 'run']],
    ['Production build', ['node_modules/typescript/bin/tsc', '-b']],
  ]) if (!run(label, args)) failed = true;
  // Vite is run separately so the build output is created only after typecheck passes.
  if (!failed && !run('Emit public deployment revision marker', ['scripts/emit-build-info.mjs'])) failed = true;
  if (!failed && !run('Vite production bundle', ['node_modules/vite/bin/vite.js', 'build'])) failed = true;
  if (!failed && !run('Compiled distribution audit', ['scripts/audit-production-dist.mjs'])) failed = true;
  if (failed) process.exitCode = 1;
  else console.log('\nPASS: all configured local release gates passed. Live-source, database, browser and independent safeguarding checks remain separate gates.');
}
