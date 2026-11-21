/**
 * v143 real service-worker source executed in a simulated CacheStorage runtime.
 * Tests install BEFORE a page is controlled, then drops the network entirely.
 * No npm package, Supabase call, Groq charge, or claim of a real browser install.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const worker = readFileSync(fileURLToPath(new URL('../public/sw.js', import.meta.url)), 'utf8');
const origin = 'https://private-preview.example';
const fakeHtml = (js = '/assets/index-aB123456.js', css = '/assets/index-aB123456.css') =>
  `<!doctype html><html><head><link rel="stylesheet" crossorigin href="${css}"></head><body><div id="root"></div><script type="module" crossorigin src="${js}"></script></body></html>`;
let count = 0;
async function pass(name, fn) { await fn(); count++; console.log('PASS ' + name); }

function rig({ html = fakeHtml(), missing = [], broken = {}, active = false } = {}) {
  let online = true;
  let skipped = 0;
  let claimed = 0;
  const handlers = new Map();
  const seen = [];
  const db = new Map([
    ['/', ['text/html', html]],
    ['/index.html', ['text/html', html]],
    ['/manifest.webmanifest', ['application/manifest+json', '{}']],
    ['/icons/zakaria-mark.svg', ['image/svg+xml', '<svg/>']],
    ['/assets/index-aB123456.js', ['text/javascript', 'document.body.dataset.app="react-entry-loaded";']],
    ['/assets/index-aB123456.css', ['text/css', 'body { color: red; }']],
    ['/assets/vendor-deadBEAF.js', ['text/javascript', 'export default 1;']],
  ]);
  for (const missingPath of missing) db.delete(missingPath);
  const stores = new Map([['zakaria-shell-v2', new Map([['/old', new Response('old')]])]]);
  const pathname = (thing) => new URL(typeof thing === 'string' ? thing : thing.url, origin).pathname;
  async function request(input) {
    const path = pathname(input);
    seen.push(path);
    if (!online) throw new Error('simulated offline');
    if (broken[path]) return broken[path];
    const row = db.get(path);
    if (!row) return new Response('missing', { status: 404 });
    const response = new Response(row[1], { status: 200, headers: { 'Content-Type': row[0], 'Cache-Control': 'public, max-age=3600' } });
    Object.defineProperty(response, 'type', { value: 'basic' });
    return response;
  }
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      addAll: async (items) => {
        // As in Cache.addAll, failed network or HTTP non-2xx rejects the install.
        const responses = await Promise.all(items.map(async item => {
          const res = await request(item);
          if (!res.ok) throw new Error('cache.addAll request failed');
          return [pathname(item), res];
        }));
        for (const [path, response] of responses) store.set(path, response.clone());
      },
      match: async (item) => store.get(pathname(item))?.clone(),
      put: async (item, response) => store.set(pathname(item), response.clone()),
    };
  };
  const caches = {
    open,
    keys: async () => [...stores.keys()],
    delete: async name => stores.delete(name),
    match: async (item) => { for (const store of stores.values()) { const hit = store.get(pathname(item)); if (hit) return hit.clone(); } },
  };
  const self = { location: { origin }, registration: { active: active ? {} : null }, addEventListener: (name, listener) => handlers.set(name, listener), skipWaiting: async () => { skipped++; }, clients: { claim: async () => { claimed++; } } };
  runInNewContext(worker, { self, caches, fetch: request, URL, Response, Request, Headers, Promise, TextDecoder, console });
  const dispatch = (name, requestInfo) => {
    let awaited = Promise.resolve();
    let answer;
    handlers.get(name)({
      request: requestInfo,
      waitUntil: promise => { awaited = Promise.all([awaited, promise]); },
      respondWith: promise => { answer = Promise.resolve(promise); },
    });
    return { wait: () => awaited, answer: () => answer };
  };
  return { dispatch, caches, stores, seen, get skipped() { return skipped; }, get claimed() { return claimed; }, offline: () => { online = false; }, online: () => { online = true; } };
}

const normal = rig();
await pass('first install precaches Vite entry script and stylesheet before SW controls the page', async () => {
  await normal.dispatch('install').wait();
  const cache = await normal.caches.open('zakaria-shell-v4');
  for (const path of ['/', '/index.html', '/manifest.webmanifest', '/icons/zakaria-mark.svg', '/assets/index-aB123456.js', '/assets/index-aB123456.css']) {
    assert.ok(await cache.match(path), `not cached: ${path}`);
  }
  assert.equal(normal.skipped, 1);
});
await pass('old v2 app cache is removed only during successful activation', async () => {
  await normal.dispatch('activate').wait();
  assert.deepEqual(await normal.caches.keys(), ['zakaria-shell-v4']);
  assert.equal(normal.claimed, 1);
});
await pass('first-ever offline reload has BOTH cached React JS and CSS', async () => {
  normal.offline();
  for (const path of ['/assets/index-aB123456.js', '/assets/index-aB123456.css']) {
    const get = normal.dispatch('fetch', { url: origin + path, method: 'GET', mode: 'cors', headers: new Headers() });
    const response = await get.answer();
    assert.equal(response.status, 200);
    assert.ok((await response.text()).length > 0);
  }
});
await pass('offline navigation serves cached index.html', async () => {
  const get = normal.dispatch('fetch', { url: origin + '/#/tab/chat', method: 'GET', mode: 'navigate', headers: new Headers() });
  const response = await get.answer();
  assert.match(await response.text(), /<div id="root">/);
});
await pass('API GET and non-GET requests never enter the worker cache', async () => {
  for (const path of ['/api/conversations', '/rest/v1/private', '/auth/v1/token', '/functions/v1/zakaria-ai-chat']) {
    assert.equal(normal.dispatch('fetch', { url: origin + path, method: 'GET', mode: 'cors', headers: new Headers() }).answer(), undefined);
  }
  assert.equal(normal.dispatch('fetch', { url: origin + '/assets/index-aB123456.js', method: 'POST', mode: 'cors', headers: new Headers() }).answer(), undefined);
});
await pass('HTTP 503 navigation returns cached shell instead of a blank application', async () => {
  normal.online();
  const failing = {};
  const unavailable = rig({ broken: failing });
  await unavailable.dispatch('install').wait();
  failing['/'] = new Response('error', { status: 503 });
  const result = await unavailable.dispatch('fetch', { url: origin + '/', method: 'GET', mode: 'navigate', headers: new Headers() }).answer();
  assert.match(await result.text(), /<script type="module"/);
});
await pass('missing compiled JavaScript fails installation, not a false offline-ready claim', async () => {
  const missing = rig({ missing: ['/assets/index-aB123456.js'] });
  await assert.rejects(() => missing.dispatch('install').wait());
  assert.equal(missing.skipped, 0);
});
await pass('script tag from a different origin fails installation', async () => {
  const bad = rig({ html: fakeHtml('https://thirdparty.invalid/script.js') });
  await assert.rejects(() => bad.dispatch('install').wait(), /Invalid React bundle entrypoint/);
  assert.equal(bad.skipped, 0);
});
await pass('unhashed JavaScript entrypoint fails installation', async () => {
  const bad = rig({ html: fakeHtml('/assets/index.js') });
  await assert.rejects(() => bad.dispatch('install').wait(), /Invalid React bundle entrypoint/);
});
await pass('missing module entrypoint fails installation', async () => {
  const bad = rig({ html: '<html><body><h1>HTML only</h1></body></html>' });
  await assert.rejects(() => bad.dispatch('install').wait(), /Missing or ambiguous/);
});
await pass('duplicate module entrypoint fails installation', async () => {
  const bad = rig({ html: fakeHtml() + '<script type="module" src="/assets/index-aB123456.js"></script>' });
  await assert.rejects(() => bad.dispatch('install').wait(), /Missing or ambiguous/);
});
await pass('noncompiled public CSS can be dynamically cached and its write is tracked by waitUntil', async () => {
  const app = rig();
  await app.dispatch('install').wait();
  const url = origin + '/assets/index-aB123456.css';
  const store = await app.caches.open('zakaria-shell-v4');
  const response = await app.dispatch('fetch', { url, method: 'GET', mode: 'cors', headers: new Headers() }).answer();
  assert.equal(response.status, 200);
  assert.ok(await store.match('/assets/index-aB123456.css'));
});
await pass('Vite modulepreload dependencies are also cached on first install', async () => {
  const html = fakeHtml().replace('<script type="module"', '<link rel="modulepreload" href="/assets/vendor-deadBEAF.js"><script type="module"');
  const app = rig({ html });
  await app.dispatch('install').wait();
  assert.ok(await (await app.caches.open('zakaria-shell-v4')).match('/assets/vendor-deadBEAF.js'));
});
await pass('missing modulepreload bundle fails installation rather than claiming offline support', async () => {
  const html = fakeHtml().replace('<script type="module"', '<link rel="modulepreload" href="/assets/vendor-deadBEAF.js"><script type="module"');
  const app = rig({ html, missing: ['/assets/vendor-deadBEAF.js'] });
  await assert.rejects(() => app.dispatch('install').wait());
  assert.equal(app.skipped, 0);
});
await pass('200 HTML fallback under JavaScript URL is rejected as an invalid asset', async () => {
  const app = rig({ broken: { '/assets/index-aB123456.js': new Response('<html>fallback</html>', { status: 200, headers: {'Content-Type':'text/html'} }) } });
  await assert.rejects(() => app.dispatch('install').wait(), /Unsafe or missing compiled React asset/);
  assert.equal(app.skipped, 0);
});
await pass('oversized compiled asset is rejected before precaching', async () => {
  const huge = new Response('console.log(1)', { status: 200, headers: { 'Content-Type': 'text/javascript', 'Content-Length': String(6 * 1024 * 1024) } });
  Object.defineProperty(huge, 'type', { value: 'basic' });
  const app = rig({ broken: { '/assets/index-aB123456.js': huge } });
  await assert.rejects(() => app.dispatch('install').wait(), /Unsafe or missing compiled React asset/);
  assert.equal(app.skipped, 0);
});
await pass('streamed oversized compiled bundle without Content-Length cannot exhaust the worker cache', async () => {
  const huge = new Response(new Uint8Array(6 * 1024 * 1024), { status: 200, headers: { 'Content-Type': 'text/javascript' } });
  Object.defineProperty(huge, 'type', { value: 'basic' });
  const app = rig({ broken: { '/assets/index-aB123456.js': huge } });
  await assert.rejects(() => app.dispatch('install').wait(), /offline limit/);
  assert.equal(app.skipped, 0);
});
await pass('decoded gzip response is cached WITHOUT obsolete Content-Encoding or compressed Content-Length', async () => {
  const asset = new Response('document.body.dataset.ok="yes";', {status: 200, headers: {
    'Content-Type': 'text/javascript', 'Cache-Control': 'public',
    'Content-Encoding': 'gzip', 'Content-Length': '15',
  }});
  Object.defineProperty(asset, 'type', { value: 'basic' });
  const app = rig({ broken: { '/assets/index-aB123456.js': asset } });
  await app.dispatch('install').wait();
  const script = await (await app.caches.open('zakaria-shell-v4')).match('/assets/index-aB123456.js');
  assert.equal(script.headers.get('content-encoding'), null);
  assert.equal(script.headers.get('content-length'), null);
  assert.match(await script.text(), /dataset.ok/);
});
await pass('assets with query-string tokens bypass SW caching', async () => {
  const app = rig();
  await app.dispatch('install').wait();
  const answer = app.dispatch('fetch', { url: origin + '/assets/index-aB123456.js?private=token', method: 'GET', mode: 'cors', headers: new Headers() }).answer();
  assert.equal(answer, undefined);
});
await pass('a replacement install cannot force activation while an older worker controls clients', async () => {
  const app = rig({ active: true });
  await app.dispatch('install').wait();
  assert.equal(app.skipped, 0);
  assert.equal(app.claimed, 0);
  assert.ok(app.stores.has('zakaria-shell-v2'));
  assert.ok(app.stores.has('zakaria-shell-v4'));
});
await pass('a failed replacement leaves the previous generation untouched', async () => {
  const app = rig({ active: true, missing: ['/assets/index-aB123456.js'] });
  await assert.rejects(() => app.dispatch('install').wait());
  assert.equal(app.skipped, 0);
  assert.equal(app.claimed, 0);
  assert.equal(await app.stores.get('zakaria-shell-v2').get('/old').text(), 'old');
});
await pass('offline lookup cannot return index or JS from an unrelated cache', async () => {
  const app = rig();
  await app.dispatch('install').wait();
  app.stores.set('unrelated-app', new Map([
    ['/assets/foreign-deadBEAF.js', new Response('unrelated payload')],
    ['/index.html', new Response('unrelated index')],
  ]));
  app.stores.get('zakaria-shell-v4').delete('/index.html');
  app.offline();
  const nav = app.dispatch('fetch', { url: origin + '/', method: 'GET', mode: 'navigate', headers: new Headers() });
  assert.equal((await nav.answer()).type, 'error');
  const asset = app.dispatch('fetch', { url: origin + '/assets/foreign-deadBEAF.js', method: 'GET', mode: 'cors', headers: new Headers() });
  await assert.rejects(() => asset.answer());
});
console.log(`v143 first-load React PWA simulation: ${count}/${count} passed. Actual Chromium install / React 18 Vite build NOT claimed.`);
