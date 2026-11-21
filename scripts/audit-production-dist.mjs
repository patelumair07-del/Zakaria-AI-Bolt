/**
 * Fail-closed inspection of the actual Vite dist/ output before upload.
 * This is an additional packaging gate, not a substitute for browser, CI,
 * deployed HTTP, database, safeguarding or professional security testing.
 * Run this AFTER a successful npm run build.
 */
import { existsSync, readFileSync, readdirSync, lstatSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyOfflineCacheStamp } from './stamp-offline-cache.mjs';

const MAX_INDEX_BYTES = 256 * 1024;
const MAX_ASSET_BYTES = 8 * 1024 * 1024;
const MAX_TOTAL_BYTES = 28 * 1024 * 1024;
const MAX_FILES = 150;
const allowedExtensions = new Set(['.html', '.js', '.css', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.ico', '.webmanifest', '.woff', '.woff2', '.ttf', '.json', '.txt']);
const allowedRootNames = new Set(['index.html', 'sw.js', 'manifest.webmanifest', 'robots.txt', 'favicon.ico', '_headers', 'build-info.json']);
const secretPatterns = [
  /\bgsk_[A-Za-z0-9]{20,}\b/,
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/,
  /\b(?:ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
  /\beyJ[A-Za-z0-9_-]{50,}\.eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b/,
];
const readAttr = (attributes, name) => {
  const match = attributes.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(["'])(.*?)\\1`, 'i'));
  return match?.[2] ?? null;
};
const isHashedAsset = (value, extension) => new RegExp(`^/assets/[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8,}\\.${extension}$`).test(value);
function fail(message) { throw new Error(`DIST AUDIT FAILED: ${message}`); }

export function auditProductionDist(directory) {
  const root = resolve(directory);
  if (!existsSync(root) || !lstatSync(root).isDirectory() || lstatSync(root).isSymbolicLink()) fail('compiled dist directory missing or unsafe');
  if (!existsSync(join(root, 'index.html'))) fail('missing compiled index.html');
  if (!existsSync(join(root, 'assets')) || !lstatSync(join(root, 'assets')).isDirectory()) fail('missing compiled assets directory');

  const paths = [];
  let totalBytes = 0;
  function walk(directoryPath) {
    for (const entry of readdirSync(directoryPath, { withFileTypes: true })) {
      const full = join(directoryPath, entry.name);
      if (entry.isSymbolicLink()) fail('symlinks must not appear in a production bundle');
      if (entry.isDirectory()) { walk(full); continue; }
      if (!entry.isFile()) fail('unsupported filesystem entry in production bundle');
      const rel = full.slice(root.length + 1).split(sep).join('/');
      if (!rel || rel.includes('..')) fail('unsafe bundled path');
      if (rel.startsWith('.') || rel.split('/').some(segment => segment.startsWith('.'))) fail('hidden files in production bundle');
      const ext = extname(rel).toLowerCase();
      if (!allowedExtensions.has(ext) && !allowedRootNames.has(rel)) fail(`unexpected production file type: ${rel}`);
      if (rel.endsWith('.map') || rel.endsWith('.ts') || rel.endsWith('.tsx')) fail(`source or source map leaked: ${rel}`);
      const stat = lstatSync(full);
      if (stat.size > MAX_ASSET_BYTES) fail(`oversized production file: ${rel}`);
      totalBytes += stat.size;
      if (totalBytes > MAX_TOTAL_BYTES) fail('production bundle exceeds total size limit');
      paths.push(rel);
      if (paths.length > MAX_FILES) fail('too many production files');
      if (['.js', '.css', '.html'].includes(ext)) {
        const content = readFileSync(full, 'utf8');
        if (secretPatterns.some(pattern => pattern.test(content))) fail(`possible credential pattern in ${rel}`);
      }
    }
  }
  walk(root);
  const revisionPath = join(root, 'build-info.json');
  if (!paths.includes('build-info.json') || lstatSync(revisionPath).size > 1024) fail('missing/oversized public build revision marker');
  let revision;
  try { revision = JSON.parse(readFileSync(revisionPath, 'utf8')); } catch { fail('invalid public build revision marker'); }
  if (!revision || revision.schema !== 1 || revision.application !== 'zakaria-ai' ||
      !(revision.commit === 'local-unverified' && revision.provenance === 'local-unverified') &&
      !(typeof revision.commit === 'string' && /^[a-f0-9]{40}$/i.test(revision.commit) &&
        ['github','vercel','netlify','cloudflare'].includes(revision.provenance))) {
    fail('invalid public build provenance fields');
  }
  const htmlPath = join(root, 'index.html');
  if (lstatSync(htmlPath).size > MAX_INDEX_BYTES) fail('compiled index.html too large');
  const html = readFileSync(htmlPath, 'utf8');
  if (!html.includes('id="root"')) fail('missing React mount point');
  const scripts = [...html.matchAll(/<script\b([^>]*)>/gi)].map(match => match[1]);
  if (scripts.length !== 1 || readAttr(scripts[0], 'type') !== 'module') fail('expected a single compiled module entrypoint');
  const script = readAttr(scripts[0], 'src');
  if (!script || !isHashedAsset(script, 'js')) fail('entrypoint is not an expected hashed Vite JS asset');
  if (!paths.includes(script.slice(1))) fail('compiled JS entrypoint is missing');
  let cssCount = 0;
  for (const match of html.matchAll(/<link\b([^>]*)>/gi)) {
    const attrs = match[1];
    if (readAttr(attrs, 'rel') !== 'stylesheet') continue;
    const href = readAttr(attrs, 'href');
    if (href?.startsWith('https://fonts.googleapis.com/css2?')) continue;
    if (!href || !isHashedAsset(href, 'css')) fail('unexpected external or unhashed CSS');
    if (!paths.includes(href.slice(1))) fail('compiled CSS asset is missing');
    cssCount++;
  }
  if (cssCount < 1) fail('expected at least one compiled application CSS asset');
  for (const rel of paths) {
    if (rel.startsWith('assets/') && /\.(js|css)$/.test(rel)) {
      if (!isHashedAsset('/' + rel, rel.endsWith('.js') ? 'js' : 'css')) fail(`unhashed application asset: ${rel}`);
    }
  }
  return { passed: true, files: paths.length, totalBytes, scripts: 1, stylesheets: cssCount };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const root = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
    const result = auditProductionDist(root);
    const workerSource = readFileSync(fileURLToPath(new URL('../public/sw.js', import.meta.url)), 'utf8');
    const cacheGeneration = verifyOfflineCacheStamp(root, workerSource);
    console.log(`PASS: release offline fingerprint verified: ${cacheGeneration}.`);
    console.log(`PASS: compiled Vite bundle audited (${result.files} files, ${result.scripts} entrypoint, ${result.stylesheets} CSS assets).`);
    console.log('LIMITS: does not imply the app runs, credentials are absent by proof, or the deployment is approved.');
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'DIST AUDIT FAILED');
    process.exitCode = 2;
  }
}
