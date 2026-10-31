/**
 * Emit a public, minimal revision marker before Vite copies public/ to dist/.
 * This is a revision-consistency check, NOT a signed supply-chain attestation.
 * No environment contents, token, user identifier, deployment URL, or secrets are embedded.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SHA = /^[a-f0-9]{40}$/i;
const PROVIDERS = [
  ['GITHUB_SHA', 'github'],
  ['VERCEL_GIT_COMMIT_SHA', 'vercel'],
  ['COMMIT_REF', 'netlify'],
  ['CF_PAGES_COMMIT_SHA', 'cloudflare'],
];
export function makeBuildInfo(env = process.env) {
  const observed = PROVIDERS.filter(([key]) => typeof env[key] === 'string' && env[key] !== '');
  if (observed.some(([key]) => !SHA.test(env[key]))) throw new Error('BLOCKED: malformed deployment commit SHA; no build marker generated.');
  const distinct = new Set(observed.map(([key]) => env[key].toLowerCase()));
  if (distinct.size > 1) throw new Error('BLOCKED: conflicting deployment commit SHAs; no build marker generated.');
  const commit = distinct.size ? [...distinct][0] : null;
  return {
    schema: 1,
    application: 'zakaria-ai',
    commit: commit ?? 'local-unverified',
    provenance: commit ? observed[0][1] : 'local-unverified',
  };
}
export function writeBuildInfo(info, projectRoot = fileURLToPath(new URL('..', import.meta.url))) {
  const publicDir = resolve(projectRoot, 'public');
  mkdirSync(publicDir, { recursive: true });
  const target = resolve(publicDir, 'build-info.json');
  writeFileSync(target, JSON.stringify(info) + '\n', { encoding: 'utf8', mode: 0o644 });
  return target;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const info = makeBuildInfo();
    writeBuildInfo(info);
    console.log(`Build provenance marker: ${info.provenance === 'local-unverified' ? 'LOCAL UNVERIFIED (cannot pass deployed revision check)' : 'verified-looking commit identifier only; staging comparison still required'}.`);
  } catch (error) { console.error(error.message); process.exitCode = 2; }
}
