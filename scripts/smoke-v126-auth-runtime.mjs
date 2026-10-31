/** Dependency-free runtime validation of the actual browser account module. */
import assert from 'node:assert/strict';
import { readFile, writeFile, unlink } from 'node:fs/promises';
const src = new URL('../src/features/account-api.ts', import.meta.url);
const fixture = new URL('../src/features/.v126-auth-runtime-check.ts', import.meta.url);
const source = await readFile(src, 'utf8');
// Node strip-types does not provide Vite's import.meta.env injection or resolve
// extensionless project imports. Patch only these test-harness integration seams.
const compiledForNode = source
  .replaceAll('import.meta.env', 'globalThis.__zakariaTestEnv')
  .replace('"./daily-deen/age-groups"', '"./daily-deen/age-groups.ts"');
await writeFile(fixture, compiledForNode);
let n = 0;
function ok(value, message) { assert.ok(value, message); n++; }
async function throws(fn, pattern, message) { await assert.rejects(fn, pattern, message); n++; }
const UUID = '00000000-0000-4000-8000-000000000123';
const OTHER = '00000000-0000-4000-8000-000000000456';
const session = { access_token: 'test-access-token', refresh_token: 'test-refresh-token', user: { id: UUID }, expires_in: 3600 };
const payload = (value, status=200) => new Response(JSON.stringify(value), {status, headers:{'content-type':'application/json'}});
const backing = new Map();
globalThis.localStorage = { setItem: (k,v)=>backing.set(k,v), getItem: (k)=>backing.get(k)??null, removeItem:(k)=>backing.delete(k) };
globalThis.__zakariaTestEnv = { VITE_SUPABASE_URL: 'https://example.supabase.co', VITE_SUPABASE_ANON_KEY:'sb_publishable_testpublickey789', DEV: false };
let response = payload(session);
let calls = [];
globalThis.fetch = async (url, opts) => { calls.push({url, opts}); return response; };
try {
  const api = await import(fixture.href);
  const signedIn = await api.signIn('user@example.com','password');
  ok(signedIn.user.id === UUID, 'valid session identifies account');
  ok(signedIn.expires_at > Math.floor(Date.now()/1000), 'valid expiry calculated');
  ok(calls[0].opts.redirect === 'error' && calls[0].opts.credentials === 'omit', 'no auth redirects or cookies');
  for (const expiry of [undefined, null, 0, -1, 1.2, '3600', 604801, Number.MAX_SAFE_INTEGER]) {
    response = payload({...session, expires_in:expiry});
    await throws(()=>api.signIn('user@example.com','password'), /Check your email/, `expiry ${String(expiry)}`);
  }
  for (const overrides of [
    {access_token:''}, {access_token:22}, {access_token:'contains spaces'},
    {refresh_token:[]}, {refresh_token:'tiny'},
    {user:[]}, {user:{id:'broken'}},
    {user:{id:UUID,user_metadata:{junk:'a'.repeat(6000)}}},
  ]) {
    response = payload({...session,...overrides});
    await throws(()=>api.signIn('user@example.com','password'), /Check your email/, 'untrusted malformed session');
  }
  response = payload({...session, user:{id:OTHER}});
  await throws(()=>api.refreshSession({...signedIn,refresh_token:'original-refresh'}), /did not match your account/, 'account swap');
  response = payload({message:'not available'}, 503);
  const fallback = await api.getProfile({...signedIn,user:{id:UUID,user_metadata:{display_name:'x'.repeat(150),age_category:'adults'}}});
  ok(fallback.displayName === null && fallback.ageCategory==='adults','fallback cannot present oversized display name');
  response = payload([{display_name:['invalid'],age_category:{}}]);
  const metadata = await api.getProfile({...signedIn,user:{id:UUID,user_metadata:{display_name:'  Aisha  ',age_category:'adults'}}});
  ok(metadata.displayName === 'Aisha' && metadata.ageCategory === 'adults', 'invalid row uses sanitised metadata');
  response = payload([{display_name:'  Test User  ',age_category:'youth'}]);
  const saved = await api.getProfile(signedIn);
  ok(saved.displayName === 'Test User' && saved.ageCategory === 'youth','valid profile parsed');
  response = payload(session);
  const refreshed = await api.refreshSession({...signedIn,refresh_token:'original-refresh'});
  ok(refreshed.user.id === UUID, 'refresh preserves identity');
  ok(calls.every(call=>String(call.url).startsWith('https://example.supabase.co/')), 'all requests bound to configured Supabase HTTPS origin');
  console.log(`v126 actual auth runtime checks passed: ${n}/${n}`);
  console.log(`SUITE PASS: ${n}/${n}`);
} finally {
  await unlink(fixture).catch(()=>{});
  delete globalThis.__zakariaTestEnv;
}
