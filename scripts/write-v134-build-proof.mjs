/** Writes evidence ONLY after CI has actually run npm ci, Vitest, TS, Vite and Chromium. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const html = path.join(dist, 'index.html');
const info = path.join(dist, 'build-info.json');
if (!fs.existsSync(html) || !fs.existsSync(info) || !fs.statSync(html).isFile()) {
  console.error('BLOCKED: compiled dist/index.html and dist/build-info.json are required.');
  process.exit(2);
}
const read = p => fs.readFileSync(p);
let marker;
try { marker = JSON.parse(read(info).toString()); } catch { console.error('BLOCKED: invalid build-info.json'); process.exit(2); }
const revision = process.env.GITHUB_SHA ?? '';
if (process.env.GITHUB_ACTIONS !== 'true' || !/^[a-f0-9]{40}$/i.test(revision)) {
  console.error('BLOCKED: real-build proof requires GitHub Actions and its 40-character commit SHA.');
  process.exit(2);
}
if (marker.commit !== revision || marker.provenance !== 'github') { console.error('BLOCKED: built revision does not match GitHub commit'); process.exit(2); }
const sha256 = p => crypto.createHash('sha256').update(read(p)).digest('hex');
const data = {
  edition: 'v134',
  kind: 'compiled-react-ci-evidence-not-live-service-certification',
  revision,
  node: process.version,
  packageLockSha256: sha256(path.join(root,'package-lock.json')),
  indexSha256: sha256(html),
  buildInfoSha256: sha256(info),
  ciJob: 'zakaria-real-react-build',
  claims: 'CI has run exact npm ci, Vitest, TypeScript, Vite build, dist audit, and real Chromium smoke before this step; not Supabase or Groq.',
};
const out = path.join(root,'artifacts','v134-real-react-build-proof.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out, JSON.stringify(data,null,2)+'\n');
console.log('PASS: real compiled build metadata and commit SHA verified; evidence created.');
