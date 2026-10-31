/** Self-contained contract tests, no real npm install or Supabase credentials. */
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkConnectedBuild, validateConnectedConfig, inspectCompiledStaging } from './check-v143-connected-build.mjs';
const ref = 'abcdefghijklmnopqrst';
const url = `https://${ref}.supabase.co`;
const key = 'sb_publishable_1234567890EXAMPLE';
let total = 0;
function check(name, fn) { fn(); total++; console.log('PASS ' + name); }
const config = { url, publicKey: key, expectedRef: ref };
check('correct public staging URL and key pass', () => assert.equal(validateConnectedConfig(config), url));
check('missing public key refuses', () => assert.throws(() => validateConnectedConfig({ ...config, publicKey: undefined }), /public/));
check('service-role key refuses', () => assert.throws(() => validateConnectedConfig({ ...config, publicKey: 'sb_secret_123456789' }), /public/));
check('HTTP staging host refuses', () => assert.throws(() => validateConnectedConfig({ ...config, url: 'http://' + ref + '.supabase.co' }), /unsafe/));
check('project mismatch refuses', () => assert.throws(() => validateConnectedConfig({ ...config, expectedRef: 'zzzzzzzzzzzzzzzzzzzz' }), /match/));
check('missing project reference refuses', () => assert.throws(() => validateConnectedConfig({ ...config, expectedRef: '' }), /ref/));
check('public source-stage config passes without dist', () => assert.deepEqual(checkConnectedBuild({ ...config, phase: 'source' }), { configurationVerified: true, compiledVerified: false }));
check('unrecognized phase refuses', () => assert.throws(() => checkConnectedBuild({ ...config, phase: 'publish' }), /--source/));
const folder = mkdtempSync(join(tmpdir(), 'zakaria-v143-staging-'));
const assets = join(folder, 'assets');
mkdirSync(assets);
const entry = 'index-aB123456.js';
const page = `<html><body><div id="root"></div><script type="module" crossorigin src="/assets/${entry}"></script></body></html>`;
const write = (js, html = page) => { writeFileSync(join(folder, 'index.html'), html); writeFileSync(join(assets, entry), js); };
try {
  write(`const endpoint=${JSON.stringify(url)};console.log(endpoint)`);
  check('actual staged compiled asset binding is verified locally', () => assert.deepEqual(inspectCompiledStaging(folder, url), { entrypointFound: true, scriptCount: 1, projectBindingVerified: true }));
  check('connected dist stage reports verified only for exact project', () => assert.equal(checkConnectedBuild({ ...config, phase: 'dist', distDir: folder }).compiledVerified, true));
  check('wrong project in compiled JS refuses', () => {
    write('const url="https://zzzzzzzzzzzzzzzzzzzz.supabase.co";');
    assert.throws(() => inspectCompiledStaging(folder, url), /bound to exactly/);
  });
  check('bundle referencing two projects refuses', () => {
    write(`const a=${JSON.stringify(url)};const b="https://zzzzzzzzzzzzzzzzzzzz.supabase.co";`);
    assert.throws(() => inspectCompiledStaging(folder, url), /bound to exactly/);
  });
  check('bundle containing server credential refuses', () => {
    write(`const a=${JSON.stringify(url)}; const secret="sb_secret_1234567890123456"`);
    assert.throws(() => inspectCompiledStaging(folder, url), /private server key/);
  });
  check('HTML shell without actual bundle refuses', () => {
    write(`const a=${JSON.stringify(url)}`, '<html><body>no module</body></html>');
    assert.throws(() => inspectCompiledStaging(folder, url), /entrypoint/);
  });
  check('wrong compiled entrypoint refuses', () => {
    write(`const a=${JSON.stringify(url)}`, `<script type="module" src="/assets/missing-aaBBccDD.js"></script>`);
    assert.throws(() => inspectCompiledStaging(folder, url), /missing/);
  });
  check('oversized compiled JavaScript refuses', () => {
    write(`const a=${JSON.stringify(url)};` + 'x'.repeat(8 * 1024 * 1024));
    assert.throws(() => inspectCompiledStaging(folder, url), /size/);
  });
} finally { rmSync(folder, { recursive: true, force: true }); }
console.log(`v143 public staging configuration and compiled React audit: ${total}/${total} passed. No live services or React compilation claimed.`);
