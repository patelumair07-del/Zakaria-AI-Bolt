/**
 * v144: privacy-safe transport regressions for the REAL staging Groq canary.
 * Every request is mocked; NO Supabase or Groq network requests occur.
 */
import assert from 'node:assert/strict';
import { runLiveStagingCanary, validateStagingProviderConfig } from './check-live-staging-provider.mjs';

const origin = 'https://abcdefghijklmnopqrst.supabase.co/';
const publishable = 'sb_publishable_' + 'p'.repeat(36);
const makeJwt = (role) => [
  Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'),
  Buffer.from(JSON.stringify({ role })).toString('base64url'),
  'mock-signature-only',
].join('.');
const anon = makeJwt('anon');
const service = makeJwt('service_role');
const cors = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const off = { mode: 'scope-blocked', content: "I'm here to help with Islam, the Deen, Islamic practice, and verified Zakaria Masjid/community information—not general worldly topics." };
const deen = { mode: 'live', content: 'Wudu is ritual purification before salah. This synthetic fixture is NOT a real Groq answer.' };
const json = (v, status=200) => new Response(JSON.stringify(v), { status, headers: cors });
function mock(reply1=off, reply2=deen, firstStatus=200) {
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, options });
    return json(calls.length === 1 ? reply1 : reply2, calls.length === 1 ? firstStatus : 200);
  };
  return { calls, fetcher };
}
const checks = [];
function check(name, fn) { checks.push({ name, fn }); }
check('legacy PUBLIC anon JWT accepted without requiring a real signature in fixture tests', () => {
  assert.ok(validateStagingProviderConfig(origin, anon));
});
check('service-role JWT rejected before network', async () => {
  const m=mock(); await assert.rejects(runLiveStagingCanary(origin, service, m.fetcher), /BLOCKED/); assert.equal(m.calls.length,0);
});
check('private sb_secret key rejected before network', async () => {
  const m=mock(); await assert.rejects(runLiveStagingCanary(origin, 'sb_secret_'+'x'.repeat(40), m.fetcher), /BLOCKED/); assert.equal(m.calls.length,0);
});
check('canary uses the deployed staging slug, never the production function', async () => {
  const m=mock(); await runLiveStagingCanary(origin,anon,m.fetcher);
  assert.equal(m.calls.length,2);
  assert.ok(m.calls.every(c=>c.url===origin.slice(0,-1)+'/functions/v1/zakaria-ai-chat-staging'));
});
check('legacy anon JWT is used in apikey AND Bearer for verify_jwt gateway', async () => {
  const m=mock(); await runLiveStagingCanary(origin,anon,m.fetcher);
  for (const {options} of m.calls) {
    assert.equal(options.headers.apikey,anon);
    assert.equal(options.headers.Authorization,'Bearer '+anon);
    assert.equal(options.credentials,'omit');
  }
});
check('modern publishable key is never misused as a Bearer JWT', async () => {
  const m=mock(); await runLiveStagingCanary(origin,publishable,m.fetcher);
  assert.equal(m.calls.length,2);
  assert.ok(m.calls.every(c=>c.options.headers.apikey===publishable && c.options.headers.Authorization===undefined));
});
check('off-topic request precedes the potentially paid Deen request', async () => {
  const m=mock(); await runLiveStagingCanary(origin,anon,m.fetcher);
  assert.match(JSON.parse(m.calls[0].options.body).message,/graphics card/);
  assert.match(JSON.parse(m.calls[1].options.body).message,/wudu/);
  assert.ok(m.calls.every(c=>JSON.parse(c.options.body).history.length===0));
});
check('JWT gateway 401 aborts without a Deen request', async () => {
  const m=mock(off,deen,401);
  await assert.rejects(runLiveStagingCanary(origin,anon,m.fetcher), /unexpected HTTP status/);
  assert.equal(m.calls.length,1);
});
check('worldly answer instead of Islamic-only refusal aborts before Deen request', async () => {
  const m=mock(deen,deen);
  await assert.rejects(runLiveStagingCanary(origin,anon,m.fetcher), /not blocked/);
  assert.equal(m.calls.length,1);
});
check('invalid destination does not receive public credentials or user messages', async () => {
  const m=mock(); await assert.rejects(runLiveStagingCanary('https://not-supabase.example/',anon,m.fetcher), /BLOCKED/); assert.equal(m.calls.length,0);
});
check('both phases use no-store and reject redirects', async () => {
  const m=mock(); await runLiveStagingCanary(origin,anon,m.fetcher);
  assert.ok(m.calls.every(c=>c.options.cache==='no-store' && c.options.redirect==='error' && c.options.method==='POST'));
});
let passed=0;
for (const {name,fn} of checks) {
  await fn(); passed++;
  console.log('PASS v144 '+passed+': '+name);
}
console.log('v144 mocked staging transport: '+passed+'/'+checks.length+' passed; no Supabase or Groq request was sent.');
