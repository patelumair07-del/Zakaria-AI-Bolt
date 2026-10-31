/**
 * v135 — safe, always-run real React build failure report.
 * No network, tokens, runner environment dump, user content or request bodies.
 * A failed/skipped step is never labelled as a compiled React success.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const names = ['install', 'vitest', 'typecheck', 'vite', 'dist_audit', 'browser'];
const valid = new Set(['success', 'failure', 'skipped', 'cancelled']);

export function buildStatus(env, hasDist) {
  const raw = {
    install: env.ZAKARIA_STEP_INSTALL,
    vitest: env.ZAKARIA_STEP_VITEST,
    typecheck: env.ZAKARIA_STEP_TYPECHECK,
    vite: env.ZAKARIA_STEP_VITE,
    dist_audit: env.ZAKARIA_STEP_DIST,
    browser: env.ZAKARIA_STEP_BROWSER,
  };
  const steps = Object.fromEntries(names.map(n => [n, valid.has(raw[n]) ? raw[n] : 'not-run']));
  const firstNotPassed = names.find(n => steps[n] !== 'success');
  const verified = env.GITHUB_ACTIONS === 'true' && /^[a-f0-9]{40}$/i.test(env.GITHUB_SHA ?? '') &&
    !firstNotPassed && hasDist;
  const blocker = verified ? null : (firstNotPassed || (hasDist ? 'unverified-ci-origin' : 'compiled-dist-missing'));
  const node = typeof env.ZAKARIA_NODE_MATRIX === 'string' && /^(22|24)$/.test(env.ZAKARIA_NODE_MATRIX)
    ? env.ZAKARIA_NODE_MATRIX : 'unknown';
  return {
    schema: 'zakaria-v135-build-status-1',
    source: 'GitHub Actions step outcomes, not self-reported benchmark assertions',
    nodeMatrix: node,
    githubRun: env.GITHUB_ACTIONS === 'true',
    revision: /^[a-f0-9]{40}$/i.test(env.GITHUB_SHA ?? '') ? env.GITHUB_SHA.toLowerCase() : null,
    steps,
    compiledDistExists: Boolean(hasDist),
    verifiedCompiledReact: Boolean(verified),
    firstBlocker: blocker,
    limitations: 'Never verifies live Supabase, Groq, religious accuracy, privacy operations or launch approval.',
  };
}

export function createReport(env = process.env) {
  const distIndex = path.join(root, 'dist', 'index.html');
  const hasDist = fs.existsSync(distIndex) && fs.statSync(distIndex).isFile();
  const status = buildStatus(env, hasDist);
  const lock = path.join(root, 'package-lock.json');
  status.lockfileSha256 = fs.existsSync(lock) ? crypto.createHash('sha256').update(fs.readFileSync(lock)).digest('hex') : null;
  const out = path.join(root, 'artifacts', 'v135-ci-build-status.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(status, null, 2) + '\n', { mode: 0o600 });
  console.log(`v135 real-build evidence: ${status.verifiedCompiledReact ? 'PASS' : 'NOT VERIFIED'}; first blocker: ${status.firstBlocker ?? 'none'}.`);
  if (env.GITHUB_STEP_SUMMARY && env.GITHUB_ACTIONS === 'true') {
    // The summary is explicitly restricted to fixed step names and statuses.
    try {
      fs.appendFileSync(env.GITHUB_STEP_SUMMARY,
        `\n### Zakaria v135 real-build status\nNode ${status.nodeMatrix}: **${status.verifiedCompiledReact ? 'VERIFIED BUILD' : 'NOT VERIFIED'}**. First blocker: **${status.firstBlocker ?? 'none'}**. This is not a live-service approval.\n`);
    } catch { /* Diagnostics must not hide original build failure. */ }
  }
  return status;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) createReport();
