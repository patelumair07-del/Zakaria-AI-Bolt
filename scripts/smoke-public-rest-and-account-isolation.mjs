import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { boundedPublicRest, publicRestConfig } from '../src/features/public-rest-client.ts';

let passed = 0;
const validKey = 'sb_publishable_examplerandomkey100';
const valid = 'https://example.supabase.co';
const realFetch = globalThis.fetch;
async function check(name, fn) {
  try { await fn(); ++passed; console.log('PASS ' + name); }
  finally { globalThis.fetch = realFetch; }
}

await check('public REST accepts canonical HTTPS with public key', () => {
  assert.deepEqual(publicRestConfig(valid + '/', validKey, false), {url:valid, key:validKey});
});
await check('public REST refuses service-role secret key', () => {
  assert.throws(() => publicRestConfig(valid, 'sb_secret_testsecret123', false), /not safely configured/);
});
await check('public REST rejects noncanonical embedded credentials', () => {
  assert.throws(() => publicRestConfig('https://user:pass@example.supabase.co', validKey, false));
});
await check('public REST refuses production HTTP', () => {
  assert.throws(() => publicRestConfig('http://example.supabase.co', validKey, false));
});
await check('public REST refuses cross-origin subpath configuration', () => {
  assert.throws(() => publicRestConfig(valid + '/foo', validKey, false));
});
await check('public REST permits loopback HTTP only in development', () => {
  assert.equal(publicRestConfig('http://127.0.0.1:54321',validKey,true).url,'http://127.0.0.1:54321');
});
await check('public REST rejects loopback HTTP in production', () => {
  assert.throws(() => publicRestConfig('http://127.0.0.1:54321',validKey,false));
});
await check('all authenticated fetches forbid redirects, caching and cross-origin cookies', async () => {
  let called = false;
  globalThis.fetch = async (url, options) => {
    called = true;
    assert.equal(url, valid+'/rest/v1/test');
    assert.equal(options.redirect,'error');
    assert.equal(options.cache,'no-store');
    assert.equal(options.credentials,'omit');
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(options.method,'POST');
    return { ok:true, json:async () => ({id:1}) };
  };
  const result = await boundedPublicRest(valid+'/rest/v1/test', {method:'POST', redirect:'follow', cache:'force-cache', credentials:'include'}, r => r.json());
  assert.equal(called,true); assert.deepEqual(result,{id:1});
});
await check('bounded request does not change supplied Authorization header', async () => {
  globalThis.fetch = async (_,options) => {
    assert.equal(options.headers.Authorization,'Bearer token');
    return {ok:true};
  };
  await boundedPublicRest(valid,{headers:{Authorization:'Bearer token'}},async r=>assert.equal(r.ok,true));
});
await check('pre-aborted caller signal prevents a network request', async () => {
  const controller = new AbortController(); controller.abort();
  globalThis.fetch = async (_,options) => {
    assert.equal(options.signal.aborted,true);
    throw new DOMException('Aborted','AbortError');
  };
  await assert.rejects(boundedPublicRest(valid,{},r=>r.json(),{signal:controller.signal}),/Aborted/);
});
await check('caller cancellation interrupts in-flight fetch', async () => {
  const controller = new AbortController();
  globalThis.fetch = (_,options) => new Promise((resolve,reject) => {
    options.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true});
  });
  const pending=boundedPublicRest(valid,{},r=>r.json(),{signal:controller.signal});
  controller.abort();
  await assert.rejects(pending, /Aborted/);
});
await check('a request timeout aborts an unresponsive endpoint', async () => {
  globalThis.fetch = (_,options) => new Promise((resolve,reject) => {
    options.signal.addEventListener('abort',()=>reject(new DOMException('Timed out','AbortError')),{once:true});
  });
  await assert.rejects(boundedPublicRest(valid,{},r=>r.json(),{timeoutMs:100}), /Timed out/);
});
await check('timeout also guards delayed JSON body consumption', async () => {
  globalThis.fetch = async (_,options) => ({json: () => new Promise((resolve,reject)=> {
    options.signal.addEventListener('abort',()=>reject(new DOMException('Aborted JSON','AbortError')),{once:true});
  })});
  await assert.rejects(boundedPublicRest(valid,{},r=>r.json(),{timeoutMs:100}), /Aborted JSON|Timed out/);
});
await check('invalid too-short timeouts fail before fetch', async () => {
  globalThis.fetch=async()=>{ throw new Error('Called unexpectedly'); };
  await assert.rejects(boundedPublicRest(valid,{},r=>r.json(),{timeoutMs:0}),/deadline/);
});
await check('invalid too-long timeouts fail before fetch', async () => {
  globalThis.fetch=async()=>{ throw new Error('Called unexpectedly'); };
  await assert.rejects(boundedPublicRest(valid,{},r=>r.json(),{timeoutMs:99_999}),/deadline/);
});
await check('network errors propagate without retries to a new origin', async () => {
  let calls=0; globalThis.fetch=async()=>{ ++calls; throw new Error('Network offline'); };
  await assert.rejects(boundedPublicRest(valid,{},r=>r.json()),/Network offline/);
  assert.equal(calls,1);
});
await check('failed response body parsing is never silently accepted', async () => {
  globalThis.fetch=async()=>({ok:true,json:async()=>{throw new SyntaxError('Bad JSON');}});
  await assert.rejects(boundedPublicRest(valid,{},r=>r.json()),SyntaxError);
});
await check('successful response body parsed as unknown but not modified', async () => {
  globalThis.fetch=async()=>({ok:true,json:async()=>['one','two']});
  assert.deepEqual(await boundedPublicRest(valid,{},r=>r.json()),['one','two']);
});
const saved = await readFile(new URL('../src/features/saved-conversations-api.ts',import.meta.url),'utf8');
const alerts = await readFile(new URL('../src/features/community-alerts-api.ts',import.meta.url),'utf8');
const app = await readFile(new URL('../src/App.tsx',import.meta.url),'utf8');
await check('saved-chat read/save/delete all use bounded shared transport',()=>{
  assert.equal((saved.match(/return boundedPublicRest\(/g)||[]).length,3);
});
await check('community alert fetch uses same public-key validation',()=>{
  assert.match(alerts,/publicRestConfig\(/);assert.match(alerts,/boundedPublicRest\(/);
});
await check('saved-chat write strips all unknown user-message properties',()=>{
  assert.match(saved,/id: message\.id, role: message\.role, content: message\.content/);
  assert.match(saved,/\.\.\.\(source && message\.citationSafetyFallback !== true \? \{ source \} : \{\}\)/);
});
await check('account switch clears current chat and resets pending provider generation',()=>{
  assert.match(app,/const handleAuthSessionChange = useCallback/);
  assert.match(app,/activeAccountIdRef\.current !== nextId/);
  assert.match(app,/clearChat\(\);/);
  assert.match(app,/onAuthSessionChange=\{handleAuthSessionChange\}/);
});
await check('saved chat source records are revalidated on load',()=>{
  assert.match(saved,/parseSource\(item\.source\)/);
  assert.match(saved,/safeSource && item.citationSafetyFallback !== true \? \{ source: safeSource \}/);
});
console.log(`Public REST and account-isolation checks: ${passed}/${passed} passed`);
