/** Dependency-free, mocked execution of the REAL account-deletion Edge handler.
 * No live Supabase, real identities, network calls, or provider secrets.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { evaluateChatOrigin } from '../supabase/functions/_shared/chat-origin-policy.ts';
import * as deleteGuard from '../supabase/functions/_shared/account-delete-guard.ts';

const raw = await readFile(new URL('../supabase/functions/zakaria-account-delete/index.ts', import.meta.url), 'utf8');
let assertions = 0;
const check = (name, fn) => { fn(); assertions++; console.log(`PASS ${name}`); };
const allowed = 'https://app.zakaria.example';
const other = 'https://staging.zakaria.example';
const blocked = 'https://wrong.example';
let configured = `${allowed},${other}`;
let authUser = { id: 'test-account-id' };
let authError = null;
let deletionError = null;
let getUserCalls = 0;
let deleteUserCalls = 0;
let deletedId = null;
let handler;

const env = {
  ZAKARIA_AI_ALLOWED_ORIGINS: configured,
  SUPABASE_URL: 'https://test.supabase.example',
  SUPABASE_ANON_KEY: 'example-public-key',
  SUPABASE_SERVICE_ROLE_KEY: 'example-private-server-key',
};
const oldDeno = globalThis.Deno;
const oldCreate = globalThis.__zakariaV106CreateClient;
const oldOrigin = globalThis.__zakariaV106Origin;
globalThis.__zakariaV106Origin = evaluateChatOrigin;
globalThis.__zakariaDeleteGuard = deleteGuard;
// A JWT-shaped token carrying a fresh interactive sign-in (signature is verified by the mocked Auth, not here).
const freshJwt = () => `h.${Buffer.from(JSON.stringify({amr:[{method:'password',timestamp:Math.floor(Date.now()/1000)}]})).toString('base64url')}.s`;
globalThis.__zakariaV106CreateClient = (_url, key) => {
  if (key === env.SUPABASE_ANON_KEY) return {auth:{getUser: async (_token) => {
    getUserCalls++;
    return {data:{user:authUser},error:authError};
  }}};
  if (key === env.SUPABASE_SERVICE_ROLE_KEY) return {rpc: async () => ({data:1,error:null}), auth:{admin:{deleteUser: async (id) => {
    deleteUserCalls++;
    deletedId = id;
    return {error:deletionError};
  }}}};
  throw new Error('unexpected key supplied to mocked Supabase');
};
globalThis.Deno = {env:{get: (name) => env[name]}, serve: (fn) => {handler = fn;}};

try {
  const injectable = raw
    .replace('import { createClient } from "npm:@supabase/supabase-js@2.49.1";', 'const createClient = globalThis.__zakariaV106CreateClient;')
    .replace('import { evaluateChatOrigin } from "../_shared/chat-origin-policy.ts";', 'const evaluateChatOrigin = globalThis.__zakariaV106Origin;')
    .replace(/import \{([^}]*)\} from "\.\.\/_shared\/account-delete-guard\.ts";/, 'const {$1} = globalThis.__zakariaDeleteGuard;');
  assert.notEqual(injectable, raw);
  const javascript = stripTypeScriptTypes(injectable, { mode: 'strip' });
  await import(`data:text/javascript;base64,${Buffer.from(javascript).toString('base64')}`);
  check('actual account-deletion handler is registered', () => assert.equal(typeof handler, 'function'));

  const req = (origin = allowed, method = 'POST', auth = `Bearer ${freshJwt()}`) => {
    const headers = {};
    if (origin !== null) headers.Origin = origin;
    if (auth !== null) headers.Authorization = auth;
    const init = {method, headers};
    if (method === 'POST') { headers['Content-Type'] = 'application/json'; init.body = JSON.stringify({confirm:'DELETE'}); }
    return new Request('https://test.supabase.example/functions/v1/zakaria-account-delete', init);
  };
  const call = async (...args) => handler(req(...args));
  const baseline = async () => { getUserCalls = 0; deleteUserCalls = 0; deletedId = null; authUser = {id:'test-account-id'}; authError = null; deletionError = null; };
  await baseline();
  let r = await call(allowed, 'OPTIONS', null);
  check('approved browser preflight receives 204', () => assert.equal(r.status, 204));
  check('approved browser origin reflected exactly', () => assert.equal(r.headers.get('Access-Control-Allow-Origin'), allowed));
  check('preflight varies by Origin', () => assert.equal(r.headers.get('Vary'), 'Origin'));
  check('preflight contains no sensitive body', () => assert.equal(r.body, null));
  check('preflight does not authenticate', () => assert.equal(getUserCalls, 0));
  check('preflight does not delete an account', () => assert.equal(deleteUserCalls, 0));
  r = await call(blocked, 'OPTIONS', null);
  check('unapproved preflight denied', () => assert.equal(r.status, 403));
  check('unapproved preflight does not reflect a browser origin', () => assert.equal(r.headers.get('Access-Control-Allow-Origin'), null));
  check('unapproved error carries vary Origin', () => assert.equal(r.headers.get('Vary'), 'Origin'));
  check('unapproved request never queries Auth', () => assert.equal(getUserCalls, 0));
  check('unapproved request never triggers deletion', () => assert.equal(deleteUserCalls, 0));
  r = await call(blocked, 'POST');
  check('unapproved actual POST is denied', () => assert.equal(r.status, 403));
  check('unapproved POST never deletes', () => assert.equal(deleteUserCalls, 0));
  check('unapproved POST is never CORS-readable', () => assert.equal(r.headers.get('Access-Control-Allow-Origin'), null));
  r = await call(allowed, 'POST', null);
  check('approved origin still requires bearer token', () => assert.equal(r.status, 401));
  check('missing bearer never calls Auth', () => assert.equal(getUserCalls, 0));
  r = await call(other);
  check('second configured origin is accepted', () => assert.equal(r.status, 200));
  check('second origin echoed only to itself', () => assert.equal(r.headers.get('Access-Control-Allow-Origin'), other));
  check('approved valid token calls getUser', () => assert.equal(getUserCalls, 1));
  check('approved valid token runs deletion once', () => assert.equal(deleteUserCalls, 1));
  check('deletion uses Auth-resolved identity', () => assert.equal(deletedId, authUser.id));
  check('success response is not cacheable', () => assert.match(r.headers.get('Cache-Control'), /no-store/));
  check('success has JSON content-type', () => assert.match(r.headers.get('Content-Type'), /application\/json/));
  check('success response indicates completion only after deletion', async () => assert.deepEqual(await r.json(), {success:true}));
  await baseline();
  authUser = null;
  r = await call(allowed);
  check('invalid authentication is denied', () => assert.equal(r.status, 401));
  check('invalid authentication never deletes', () => assert.equal(deleteUserCalls, 0));
  await baseline();
  deletionError = new Error('mocked deletion rejection');
  r = await call(allowed);
  check('failed deletion is not reported as success', () => assert.equal(r.status, 500));
  check('failed deletion response not cached', () => assert.match(r.headers.get('Cache-Control'), /no-store/));
  await baseline();
  delete env.SUPABASE_SERVICE_ROLE_KEY;
  r = await call(allowed);
  check('missing server secret fails closed', () => assert.equal(r.status, 503));
  check('missing server secret cannot delete', () => assert.equal(deleteUserCalls, 0));
  env.SUPABASE_SERVICE_ROLE_KEY = 'example-private-server-key';
  env.ZAKARIA_AI_ALLOWED_ORIGINS = undefined;
  await baseline();
  r = await call(allowed);
  check('missing origin configuration fails closed for browsers', () => assert.equal(r.status, 403));
  check('missing origin configuration never authenticates a browser request', () => assert.equal(getUserCalls, 0));
  env.ZAKARIA_AI_ALLOWED_ORIGINS = `${allowed},*`;
  r = await call(allowed);
  check('invalid wildcard item invalidates the whole origin list', () => assert.equal(r.status, 403));
  env.ZAKARIA_AI_ALLOWED_ORIGINS = configured;
  await baseline();
  r = await call(null, 'POST', null);
  check('server-side no-Origin still requires bearer token', () => assert.equal(r.status, 401));
  check('server-side response receives no wildcard CORS', () => assert.equal(r.headers.get('Access-Control-Allow-Origin'), null));
  await baseline();
  r = await call(null);
  check('authenticated server-to-server request can pass origin gate', () => assert.equal(r.status, 200));
  check('authenticated no-Origin request still verifies user', () => assert.equal(getUserCalls, 1));
  check('authenticated no-Origin request still deletes only Auth-resolved user', () => assert.equal(deletedId, authUser.id));
  check('handler source no longer declares wildcard CORS', () => assert.doesNotMatch(raw, /"Access-Control-Allow-Origin":\s*"\*"/));
  console.log(`\n${assertions}/${assertions} v106 account deletion origin + mock handler checks passed.`);
  console.log('Scope: real handler logic with mocked Supabase Auth/admin, not deployed Supabase or DB verification.');
} finally {
  if (oldDeno === undefined) delete globalThis.Deno; else globalThis.Deno = oldDeno;
  if (oldCreate === undefined) delete globalThis.__zakariaV106CreateClient; else globalThis.__zakariaV106CreateClient = oldCreate;
  if (oldOrigin === undefined) delete globalThis.__zakariaV106Origin; else globalThis.__zakariaV106Origin = oldOrigin;
}
