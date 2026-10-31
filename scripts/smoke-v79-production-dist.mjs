import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { auditProductionDist } from './audit-production-dist.mjs';
const tmp = mkdtempSync(join(tmpdir(), 'zakaria-dist-audit-'));
let passed = 0;
function check(name, fn) { fn(); passed++; console.log(`PASS ${name}`); }
function fixture(name, { index, js = 'const app = true;', css = 'body { color: green; }', extra = {} } = {}) {
  const dir = join(tmp, name);
  mkdirSync(join(dir, 'assets'), {recursive: true});
  writeFileSync(join(dir, 'index.html'), index ?? '<html><body><div id="root"></div><script type="module" src="/assets/index-abcd1234.js"></script><link rel="stylesheet" href="/assets/index-abcd1234.css"/></body></html>');
  if (js !== null) writeFileSync(join(dir, 'assets/index-abcd1234.js'), js);
  if (css !== null) writeFileSync(join(dir, 'assets/index-abcd1234.css'), css);
  writeFileSync(join(dir, 'build-info.json'), JSON.stringify({schema:1,application:'zakaria-ai',commit:'local-unverified',provenance:'local-unverified'}));
  for (const [file, value] of Object.entries(extra)) {
    mkdirSync(join(dir, file.split('/').slice(0,-1).join('/')), { recursive: true });
    writeFileSync(join(dir, file), value);
  }
  return dir;
}
try {
  check('accepts a minimal compiled React entrypoint and CSS', () => assert.equal(auditProductionDist(fixture('valid')).passed, true));
  check('accepts the project manifest and public service worker', () => assert.equal(auditProductionDist(fixture('public', { extra: {'sw.js':'self.addEventListener("fetch", () => {});', 'manifest.webmanifest':'{}', '_headers':'/*\n  X-Content-Type-Options: nosniff'} })).passed, true));
  check('accepts the permitted Google Fonts stylesheet', () => assert.equal(auditProductionDist(fixture('fonts', {index:'<div id="root"></div><script type="module" src="/assets/index-abcd1234.js"></script><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter"/><link rel="stylesheet" href="/assets/index-abcd1234.css"/>'})).stylesheets, 1));
  check('rejects absent compiled JS file', () => assert.throws(() => auditProductionDist(fixture('missing-js', {js:null})), /missing/));
  check('rejects absent CSS file', () => assert.throws(() => auditProductionDist(fixture('missing-css', {css:null})), /missing/));
  check('rejects leftover TSX entrypoint in HTML', () => assert.throws(() => auditProductionDist(fixture('ts-source', {index:'<div id="root"></div><script type="module" src="/src/main.tsx"></script>'})), /hashed/));
  check('rejects external module scripts', () => assert.throws(() => auditProductionDist(fixture('external-js', {index:'<div id="root"></div><script type="module" src="https://evil.example/index-abcd1234.js"></script>'})), /hashed/));
  check('rejects inline script replacing module file', () => assert.throws(() => auditProductionDist(fixture('inline-js', {index:'<div id="root"></div><script>window.x=1</script>'})), /module/));
  check('rejects multiple app scripts', () => assert.throws(() => auditProductionDist(fixture('multi-js', {index:'<div id="root"></div><script type="module" src="/assets/index-abcd1234.js"></script><script type="module" src="/assets/index-abcd1234.js"></script>'})), /single/));
  check('rejects external non-allowlisted CSS', () => assert.throws(() => auditProductionDist(fixture('external-css', {index:'<div id="root"></div><script type="module" src="/assets/index-abcd1234.js"></script><link rel="stylesheet" href="https://evil.example/hack.css"/>'})), /external/));
  check('rejects missing mount point', () => assert.throws(() => auditProductionDist(fixture('no-root', {index:'<script type="module" src="/assets/index-abcd1234.js"></script><link rel="stylesheet" href="/assets/index-abcd1234.css"/>'})), /mount/));
  check('rejects missing stylesheet declaration', () => assert.throws(() => auditProductionDist(fixture('no-css', {index:'<div id="root"></div><script type="module" src="/assets/index-abcd1234.js"></script>'})), /CSS/));
  check('rejects source maps in distribution', () => assert.throws(() => auditProductionDist(fixture('maps', {extra:{'assets/index-abcd1234.js.map':'{}'}})), /unexpected|source map/));
  check('rejects private environment file', () => assert.throws(() => auditProductionDist(fixture('env', {extra:{'.env':'secret'}})), /hidden|unexpected/));
  check('rejects accidental SQL scripts', () => assert.throws(() => auditProductionDist(fixture('sql', {extra:{'schema.sql':'SELECT 1;'}})), /unexpected/));
  check('rejects Groq API keys in compiled JS', () => assert.throws(() => auditProductionDist(fixture('groq', {js:'const key="gsk_'+'A'.repeat(25)+'"'})), /credential/));
  check('rejects GitHub tokens in compiled JS', () => assert.throws(() => auditProductionDist(fixture('github', {js:'const key="ghp_'+'A'.repeat(35)+'"'})), /credential/));
  check('rejects unhashed application assets', () => assert.throws(() => auditProductionDist(fixture('unhashed', {extra:{'assets/unsafe.js':'console.log(1)'}})), /unhashed/));
  check('rejects oversized CSS assets', () => assert.throws(() => auditProductionDist(fixture('large', {css:'X'.repeat(8*1024*1024+1)})), /oversized/));
  check('CI and release scripts require compiled distribution audit', () => {
    const root = new URL('../', import.meta.url);
    const workflow = readFileSync(new URL('.github/workflows/zakaria-ai-ci.yml', root), 'utf8');
    const release = readFileSync(new URL('scripts/verify-release.mjs', root), 'utf8');
    const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
    assert.equal(pkg.scripts['verify:dist'], 'node scripts/audit-production-dist.mjs');
    assert.match(workflow, /run: npm run verify:dist/);
    assert.match(release, /Compiled distribution audit/);
  });
  check('CI preserves a compiled artifact only after successful tests', () => {
    const workflow = readFileSync(new URL('../.github/workflows/zakaria-ai-ci.yml', import.meta.url), 'utf8');
    assert.match(workflow, /name: zakaria-ai-compiled-review-build/);
    assert.match(workflow, /if: success\(\)[\s\S]*?name: zakaria-ai-compiled-review-build/);
    assert.match(workflow, /path: dist\//);
    assert.match(workflow, /if-no-files-found: error/);
  });
  console.log(`\n${passed}/${passed} compiled distribution audit checks passed.`);
} finally { rmSync(tmp, { recursive: true, force: true }); }
