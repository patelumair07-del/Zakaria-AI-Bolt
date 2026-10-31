/** Dependency-free runtime validation of the actual browser account module. */
import assert from 'node:assert/strict';
import { readFile, writeFile, unlink } from 'node:fs/promises';
const src = new URL('../src/features/account-api.ts', import.meta.url);
const fixture = new URL('../src/features/.v128-auth-runtime-check.ts', import.meta.url);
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
  // API boundary tests: bypass every form and call the real account functions.
  for (const invalid of ['', 'no-at', 'foo@bar', 'a b@example.org', 'x\ny@example.org', 'a@b@c.org', 'a'.repeat(255)+'@x.org']) {
    await throws(() => api.signIn(invalid, 'password'), /valid email/, 'invalid sign-in email rejected');
  }
  for (const invalid of ['', '1234567', 'x'.repeat(129)]) {
    await throws(() => api.signUp('user@example.com',invalid,'Aisha','adults'), /between 8 and 128/, 'invalid signup password rejected');
  }
  await throws(() => api.signUp('bad','password123','Aisha','adults'), /valid email/, 'invalid signup email rejected');
  await throws(() => api.signIn('user@example.com',''), /Enter your password/, 'blank login password rejected');
  await throws(() => api.signIn('user@example.com','z'.repeat(4097)), /Enter your password/, 'oversized login password rejected');
  const callCount = calls.length;
  await throws(() => api.requestPasswordReset('bad','https://example.org/'), /valid email/, 'invalid recovery email blocked');
  for (const url of ['http://app.example.org/', 'https://app.example.org/other', 'https://app.example.org/?redirect=elsewhere', 'https://app.example.org/#bad', 'javascript:alert(1)']) {
    await throws(() => api.requestPasswordReset('user@example.com',url), /return address/, 'unsafe recovery redirect rejected');
  }
  ok(calls.length === callCount, 'invalid input never sent to auth service');
  for (const token of ['no', 'has space', '\ninvalid', 't'.repeat(12001)]) {
    await throws(() => api.updatePassword(token,'newpassword123'), /reset link/, 'malformed reset token rejected');
  }
  await throws(() => api.updatePassword('valid-token','short'), /between 8 and 128/, 'weak recovery password rejected');
  // Storage permissions can change between calls. Reads must fail closed and
  // removal failures must NOT be reported as a successful sign-out.
  globalThis.localStorage = {getItem(){throw Error('Storage blocked')}, removeItem(){throw Error('Storage blocked')}};
  ok(api.readStoredSession() === null, 'storage read exceptions fail closed without crash');
  assert.throws(()=>api.clearStoredSession(), /Browser storage is unavailable/);n++;
  globalThis.localStorage = {getItem: (k)=>backing.get(k)??null,removeItem:(k)=>backing.delete(k),setItem:(k,v)=>backing.set(k,v)};
  api.storeSession(signedIn);
  ok(api.readStoredSession()?.user.id === UUID, 'healthy browser storage still restores a valid session');
  api.clearStoredSession();
  ok(api.readStoredSession() === null, 'healthy browser storage still signs out');
  // A late logout or deletion must not clear a different user's login.
  const otherSession = { ...signedIn, user: { id: OTHER } };
  api.storeSession(otherSession);
  ok(api.clearStoredSessionForAccount(signedIn) === false, 'different signed-in account is not cleared');
  ok(api.readStoredSession()?.user.id === OTHER, 'different account credentials remain available');
  response = payload({success:true});
  await api.deleteAccount(signedIn);
  ok(api.readStoredSession()?.user.id === OTHER, 'late deletion success preserves a different account');
  response = new Response(null,{status:204});
  await api.signOut(signedIn);
  ok(api.readStoredSession()?.user.id === OTHER, 'late signout success preserves a different account');
  api.storeSession(signedIn);
  ok(api.clearStoredSessionForAccount(signedIn) === true, 'same-account local signout succeeds');
  ok(api.readStoredSession() === null, 'same-account credentials are erased');
  api.storeSession(signedIn);
  response = new Response(null,{status:204});
  await api.signOut(signedIn);
  ok(api.readStoredSession() === null, 'ordinary signout still removes signed-in account');
  api.storeSession(signedIn);
  response = payload({success:true});
  await api.deleteAccount(signedIn);
  ok(api.readStoredSession() === null, 'ordinary account deletion still removes session');
  // Recovery token A must not sign out B. The successful response is
  // treated as untrusted until it identifies the updated Supabase user.
  api.storeSession(otherSession);
  response = payload({id:UUID});
  await api.updatePassword('valid-recovery-token','strong-password123');
  ok(api.readStoredSession()?.user.id === OTHER, 'recovery for A preserves stored session B');
  api.storeSession(signedIn);
  response = payload({id:OTHER});
  await api.updatePassword('valid-recovery-token','strong-password123');
  ok(api.readStoredSession()?.user.id === UUID, 'recovery for B preserves stored session A');
  // For the matching user, recovery must still wipe the previous local tokens.
  response = payload({id:UUID});
  await api.updatePassword('valid-recovery-token','strong-password123');
  ok(api.readStoredSession() === null, 'recovery for A clears A previous access/refresh tokens');
  api.storeSession(otherSession);
  response = payload({id:OTHER});
  await api.updatePassword('valid-recovery-token','strong-password123');
  ok(api.readStoredSession() === null, 'recovery for B clears B previous access/refresh tokens');
  api.storeSession(signedIn);
  for (const bad of [null, {}, [], {id:'not-uuid'}, {id:123}, {id:UUID.toUpperCase().replace('00000000','zzzzzzzz')}]) {
    response = payload(bad);
    await throws(() => api.updatePassword('valid-recovery-token','strong-password123'), /did not confirm which account/, 'malformed recovery confirmation rejected');
    ok(api.readStoredSession()?.user.id === UUID, 'malformed confirmation cannot sign out a user');
  }
  response = new Response(null, {status:204});
  await throws(() => api.updatePassword('valid-recovery-token','strong-password123'), /did not confirm which account/, 'bodyless HTTP success is not account proof');
  ok(api.readStoredSession()?.user.id === UUID, 'bodyless HTTP success preserves existing account');
  response = payload({id:UUID, padding:'x'.repeat(70000)});
  await throws(() => api.updatePassword('valid-recovery-token','strong-password123'), /did not confirm which account/, 'oversized confirmation rejected');
  ok(api.readStoredSession()?.user.id === UUID, 'oversized confirmation preserves existing account');
  response = payload({error:'expired'},401);
  await throws(() => api.updatePassword('valid-recovery-token','strong-password123'), /invalid or expired/, 'rejected recovery token fails closed');
  ok(api.readStoredSession()?.user.id === UUID, 'rejected recovery preserves existing account');
  response = payload({id:UUID});
  globalThis.localStorage = {getItem(){throw Error('Storage blocked')},removeItem(){throw Error('Storage blocked')}};
  await api.updatePassword('valid-recovery-token','strong-password123');
  ok(true,'blocked storage does not crash confirmed recovery');
  globalThis.localStorage = {getItem:(k)=>backing.get(k)??null,removeItem:(k)=>backing.delete(k),setItem:(k,v)=>backing.set(k,v)};
  console.log(`v128 real account-boundary runtime checks passed: ${n}/${n}`);
  console.log(`SUITE PASS: ${n}/${n}`);
} finally {
  await unlink(fixture).catch(()=>{});
  delete globalThis.__zakariaTestEnv;
}
