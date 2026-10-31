/**
 * All v147 gateway probes are mocked. THIS TEST NEVER CONTACTS SUPABASE/GROQ.
 */
import assert from 'node:assert/strict';
import { runZeroSpendStagingGatewayPreflight, validateZeroSpendStagingConfig } from './check-v147-zero-spend-staging-gateway.mjs';

const project = 'abcdefghijklmnopqrst';
const url = 'https://' + project + '.supabase.co/';
const allowedOrigin = 'https://private-staging.example.org';
const jwt = role => [
  Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'),
  Buffer.from(JSON.stringify({ role })).toString('base64url'),
  'not-a-real-signature',
].join('.');
const anon = jwt('anon');
const full = { url, key: anon, expectedProjectRef: project, allowedOrigin, approved: '1' };
const cors = {
  'access-control-allow-origin': allowedOrigin,
  vary: 'Origin',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
  'cache-control': 'no-store, max-age=0',
  'x-content-type-options': 'nosniff',
};
const response = (status, headers = cors) => new Response(status === 204 ? null : '{"error":"Method not allowed"}', { status, headers });
function mock(optionsStatus = 204, getStatus = 405, optionsHeaders = cors, getHeaders = cors) {
  const calls = [];
  return {
    calls,
    fetcher: async (endpoint, init) => {
      calls.push({ endpoint, init });
      return calls.length === 1 ? response(optionsStatus, optionsHeaders) : response(getStatus, getHeaders);
    },
  };
}
const checks = [];
function check(title, run) { checks.push({ title, run }); }

check('explicit opt-in and pinned project required before any request', async () => {
  const m = mock();
  await assert.rejects(runZeroSpendStagingGatewayPreflight({ ...full, approved: undefined }, m.fetcher), /BLOCKED/);
  await assert.rejects(runZeroSpendStagingGatewayPreflight({ ...full, expectedProjectRef: 'z'.repeat(20) }, m.fetcher), /BLOCKED/);
  assert.equal(m.calls.length, 0);
});
check('public legacy anon JWT is allowed by local config parser', () => assert.ok(validateZeroSpendStagingConfig(full)));
check('publishable, secret and service-role keys fail before network', async () => {
  const m = mock();
  for (const key of ['sb_publishable_'+'a'.repeat(40), 'sb_secret_'+'s'.repeat(40), jwt('service_role')]) {
    await assert.rejects(runZeroSpendStagingGatewayPreflight({ ...full, key }, m.fetcher), /BLOCKED/);
  }
  assert.equal(m.calls.length, 0);
});
check('outside project origin and URL tricks fail closed', async () => {
  const m = mock();
  for (const candidate of [
    'https://attacker.example/', 'http://' + project + '.supabase.co/',
    url + 'redirect', 'https://' + project + '.supabase.co@attacker.example/',
    url + '?x=1',
  ]) {
    await assert.rejects(runZeroSpendStagingGatewayPreflight({ ...full, url: candidate }, m.fetcher), /BLOCKED/);
  }
  assert.equal(m.calls.length, 0);
});
check('malformed and HTTP/opaque browser origins fail closed', async () => {
  const m = mock();
  for (const origin of [
    'null', 'https://*.example.org', 'http://private-staging.example.org',
    'https://private-staging.example.org/', 'https://private-staging.example.org/path',
    'https://private-staging.example.org?token=1',
  ]) {
    await assert.rejects(runZeroSpendStagingGatewayPreflight({ ...full, allowedOrigin: origin }, m.fetcher), /BLOCKED/);
  }
  assert.equal(m.calls.length, 0);
});
check('staging slug only, with exact pinned endpoint', async () => {
  const m=mock(); await runZeroSpendStagingGatewayPreflight(full,m.fetcher);
  assert.equal(m.calls.length,2);
  assert.ok(m.calls.every(c=>c.endpoint==='https://'+project+'.supabase.co/functions/v1/zakaria-ai-chat-staging'));
});
check('strictly OPTIONS then GET; never POST or user body', async () => {
  const m=mock(); await runZeroSpendStagingGatewayPreflight(full,m.fetcher);
  assert.deepEqual(m.calls.map(c=>c.init.method),['OPTIONS','GET']);
  for(const {init} of m.calls) {
    assert.equal('body' in init, false);
    assert.equal(init.credentials,'omit');
    assert.equal(init.cache,'no-store');
    assert.equal(init.redirect,'error');
  }
});
check('browser OPTIONS has no credentials; GET carries public anon JWT', async () => {
  const m=mock(); await runZeroSpendStagingGatewayPreflight(full,m.fetcher);
  const preflight=m.calls[0].init.headers;
  assert.equal(preflight.Origin,allowedOrigin);
  assert.equal('Authorization' in preflight,false);
  assert.equal('apikey' in preflight,false);
  assert.equal(preflight['Access-Control-Request-Method'],'POST');
  assert.match(preflight['Access-Control-Request-Headers'], /authorization/);
  const request=m.calls[1].init.headers;
  assert.equal(request.apikey,anon);
  assert.equal(request.Authorization,'Bearer '+anon);
  assert.equal(request.Origin,allowedOrigin);
});
check('successful response reports gateway only, never chat/paid-model success', async () => {
  const result=await runZeroSpendStagingGatewayPreflight(full,mock().fetcher);
  assert.deepEqual(result,{ cors:'verified',jwtGateway:'verified',providerRequests:0,chatRequests:0,ipRateLimit:'not-tested',status:'gateway-only' });
});
check('JWT platform 401 stops after OPTIONS', async () => {
  const m=mock(401); await assert.rejects(runZeroSpendStagingGatewayPreflight(full,m.fetcher), /401 authentication/);
  assert.equal(m.calls.length,1);
});
check('origin 403 stops before GET', async () => {
  const m=mock(403); await assert.rejects(runZeroSpendStagingGatewayPreflight(full,m.fetcher), /403 origin-denied/);
  assert.equal(m.calls.length,1);
});
check('forged permissive wildcard CORS never passes', async () => {
  const m=mock(204,405,{...cors,'access-control-allow-origin':'*'});
  await assert.rejects(runZeroSpendStagingGatewayPreflight(full,m.fetcher), /security response headers/);
  assert.equal(m.calls.length,1);
});
check('missing no-store or nosniff prevents GET', async () => {
  for(const headers of [
    {...cors,'cache-control':'public'},
    {...cors,'x-content-type-options':'missing'},
    {...cors, vary:'Accept'},
  ]) {
    const m=mock(204,405,headers);
    await assert.rejects(runZeroSpendStagingGatewayPreflight(full,m.fetcher), /security response headers/);
    assert.equal(m.calls.length,1);
  }
});
check('incomplete OPTIONS allowed-methods/headers blocks GET', async () => {
  for(const headers of [
    {...cors,'access-control-allow-methods':'GET, OPTIONS'},
    {...cors,'access-control-allow-headers':'Content-Type, Apikey'},
  ]) {
    const m=mock(204,405,headers);
    await assert.rejects(runZeroSpendStagingGatewayPreflight(full,m.fetcher), /required chat method and headers/);
    assert.equal(m.calls.length,1);
  }
});
check('GET wrong handler status or CORS never returns a false pass', async () => {
  for(const status of [200,401,403,404,429,503]) {
    const m=mock(204,status);
    await assert.rejects(runZeroSpendStagingGatewayPreflight(full,m.fetcher), /GET did not reach/);
    assert.equal(m.calls.length,2);
  }
  const m=mock(204,405,cors,{...cors,'access-control-allow-origin':'https://other.example.org'});
  await assert.rejects(runZeroSpendStagingGatewayPreflight(full,m.fetcher), /security response headers/);
});
check('network exception hides fetch details, origin and JWT', async () => {
  await assert.rejects(runZeroSpendStagingGatewayPreflight(full,async () => {
    throw new Error('secret URL '+url+' key '+anon);
  }), error => {
    assert.doesNotMatch(error.message, /abcdefghijklmnopqrst|not-a-real-signature|secret URL/);
    return /did not accept the OPTIONS/.test(error.message);
  });
});
check('unapproved preflight never fetches, even when the caller injects a fetcher', async () => {
  let used=false;
  await assert.rejects(runZeroSpendStagingGatewayPreflight({ ...full, approved:'false' },async () => {used=true;}),/BLOCKED/);
  assert.equal(used,false);
});

let passed=0;
for(const {title,run} of checks) {
  await run();
  console.log('PASS v147 '+(++passed)+': '+title);
}
console.log('v147 zero-spend gateway mocked checks: '+passed+'/'+checks.length+' passed; no network, Groq or paid-model call.');
