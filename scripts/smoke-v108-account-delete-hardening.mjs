/** Mocked execution of the REAL account-deletion handler: server-enforced confirmation,
 * recent interactive sign-in (step-up) and per-account attempt limiting. No live Supabase. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { evaluateChatOrigin } from '../supabase/functions/_shared/chat-origin-policy.ts';
import * as guard from '../supabase/functions/_shared/account-delete-guard.ts';
import { readBoundedTextBody } from '../supabase/functions/_shared/bounded-request-body.ts';

const raw = await readFile(new URL('../supabase/functions/zakaria-account-delete/index.ts', import.meta.url), 'utf8');
const clientSource = await readFile(new URL('../src/features/account-api.ts', import.meta.url), 'utf8');
const uiSource = await readFile(new URL('../src/components/AccountPanel.tsx', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const now = () => Math.floor(Date.now() / 1000);
const jwt = (claims) => `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;
const fresh = () => jwt({ amr: [{ method: 'password', timestamp: now() }] });

// ---- guard unit tests ----
ok(guard.readJwtClaims('not-a-jwt') === null, 'malformed token yields no claims');
ok(guard.readJwtClaims('a.b.c') === null, 'undecodable payload yields no claims');
ok(guard.hasRecentInteractiveLogin(fresh(), now()), 'fresh password sign-in is accepted');
ok(!guard.hasRecentInteractiveLogin(jwt({ amr: [{ method: 'password', timestamp: now() - 301 }] }), now()), 'sign-in older than 5 minutes is rejected');
ok(guard.hasRecentInteractiveLogin(jwt({ amr: [{ method: 'password', timestamp: now() - 299 }] }), now()), 'sign-in just inside the window is accepted');
ok(!guard.hasRecentInteractiveLogin(jwt({ amr: [{ method: 'password', timestamp: now() + 600 }] }), now()), 'future timestamp is rejected');
ok(!guard.hasRecentInteractiveLogin(jwt({ sub: 'x' }), now()), 'token without amr is rejected');
ok(!guard.hasRecentInteractiveLogin(jwt({ amr: [{ method: 'token_refresh', timestamp: now() }] }), now()), 'a refresh is not an interactive sign-in');
ok(!guard.hasRecentInteractiveLogin(jwt({ amr: [{ method: 'anonymous', timestamp: now() }] }), now()), 'anonymous is rejected');
ok(!guard.hasRecentInteractiveLogin(jwt({ amr: 'password' }), now()), 'malformed amr is rejected');
ok(guard.hasRecentInteractiveLogin(jwt({ amr: [{ method: 'token_refresh', timestamp: now() }, { method: 'otp', timestamp: now() - 10 }] }), now()), 'any recent interactive method is enough');
ok(guard.isDeletionConfirmed('{"confirm":"DELETE"}'), 'exact confirmation accepted');
for (const bad of ['', '{}', '{"confirm":"delete"}', '{"confirm":true}', 'DELETE', '[]', 'null', '{"confirm":"DELETE"', 'x'.repeat(2000)]) ok(!guard.isDeletionConfirmed(bad), `rejected body: ${bad.slice(0, 20)}`);
guard.resetDeletionAttemptsForTests();
let allowed = 0; for (let i = 0; i < 8; i++) if (guard.allowDeletionAttempt('acct-a', 1000 + i)) allowed++;
ok(allowed === guard.MAX_DELETE_ATTEMPTS, 'limiter stops after the maximum attempts');
ok(guard.allowDeletionAttempt('acct-b', 1000), 'limiter is per account');
ok(guard.allowDeletionAttempt('acct-a', 1000 + guard.DELETE_ATTEMPT_WINDOW_MS + 100), 'limiter window expires');

// ---- real handler with mocked Supabase ----
const env = { ZAKARIA_AI_ALLOWED_ORIGINS: 'https://app.zakaria.example', SUPABASE_URL: 'https://t.example', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service' };
let authUser = { id: 'acct-1' }; let deleteCalls = 0; let deletedId = null; let handler;
const reservations = new Map();
globalThis.__v108Create = (_u, key) => key === 'anon'
  ? { auth: { getUser: async () => ({ data: { user: authUser }, error: authUser ? null : new Error('bad') }) } }
  : { rpc: async (_name, args) => { const id = args.p_account_id; const next = Math.min(6, (reservations.get(id) ?? 0) + 1); reservations.set(id, next); return {data:next,error:null}; }, auth: { admin: { deleteUser: async (id) => { deleteCalls++; deletedId = id; return { error: null }; } } } };
globalThis.__v108Origin = evaluateChatOrigin; globalThis.__v108Guard = guard; globalThis.__v108Bounded = readBoundedTextBody;
globalThis.Deno = { env: { get: (k) => env[k] }, serve: (fn) => { handler = fn; } };
const injectable = raw
  .replace('import { createClient } from "npm:@supabase/supabase-js@2.49.1";', 'const createClient = globalThis.__v108Create;')
  .replace('import { evaluateChatOrigin } from "../_shared/chat-origin-policy.ts";', 'const evaluateChatOrigin = globalThis.__v108Origin;')
  .replace('import { readBoundedTextBody } from "../_shared/bounded-request-body.ts";', 'const readBoundedTextBody = globalThis.__v108Bounded;')
  .replace(/import \{([^}]*)\} from "\.\.\/_shared\/account-delete-guard\.ts";/, 'const {$1} = globalThis.__v108Guard;');
assert.notEqual(injectable, raw);
assert.ok(injectable.includes('const readBoundedTextBody = globalThis.__v108Bounded;'), 'bounded request reader must be injected into the handler runtime');
assert.doesNotMatch(injectable, /^import .*bounded-request-body/m, 'handler fixture must not retain an unresolved relative helper import');
await import(`data:text/javascript;base64,${Buffer.from(stripTypeScriptTypes(injectable, { mode: 'strip' })).toString('base64')}`);
ok(typeof handler === 'function', 'handler registered');

const call = (token, body) => handler(new Request('https://t.example/functions/v1/zakaria-account-delete', {
  method: 'POST', headers: { Origin: 'https://app.zakaria.example', Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body }),
}));
const callStream = (token, body, extraHeaders = {}) => handler(new Request('https://t.example/functions/v1/zakaria-account-delete', { method: 'POST', headers: { Origin: 'https://app.zakaria.example', Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...extraHeaders }, body, duplex: 'half' }));
const reset = () => { guard.resetDeletionAttemptsForTests(); reservations.clear(); deleteCalls = 0; deletedId = null; authUser = { id: 'acct-1' }; };

reset(); let r = await call(fresh());
ok(r.status === 400 && deleteCalls === 0, 'no body: refused, nothing deleted');
reset(); r = await call(fresh(), '{"confirm":"delete"}');
ok(r.status === 400 && deleteCalls === 0, 'wrong confirmation: refused');
reset(); r = await call(fresh(), JSON.stringify({ confirm: 'DELETE', pad: 'x'.repeat(2000) }));
ok(r.status === 400 && deleteCalls === 0, 'oversized body: refused');
reset(); r = await callStream(fresh(), new ReadableStream({ start(c) { c.enqueue(new Uint8Array(1025)); c.close(); } }));
ok(r.status === 400 && deleteCalls === 0, 'streamed oversized body: refused by real handler');
reset(); r = await callStream(fresh(), new ReadableStream({ start(c) { c.enqueue(new Uint8Array(1025)); c.close(); } }), { 'Content-Length': '1' });
ok(r.status === 400 && deleteCalls === 0, 'understated Content-Length cannot bypass real handler byte cap');
reset(); r = await callStream(fresh(), new ReadableStream({ start(c) { c.enqueue(new Uint8Array([0xc3, 0x28])); c.close(); } }));
ok(r.status === 400 && deleteCalls === 0, 'invalid UTF-8 body: refused by real handler');
reset(); r = await call(jwt({ amr: [{ method: 'password', timestamp: now() - 900 }] }), '{"confirm":"DELETE"}');
ok(r.status === 403 && deleteCalls === 0, 'stale sign-in: refused');
ok((await r.json()).code === 'recent_login_required', 'stale sign-in tells the client to re-enter the password');
ok(/no-store/.test(r.headers.get('Cache-Control')), 'refusal is not cacheable');
reset(); r = await call(jwt({ sub: 'x' }), '{"confirm":"DELETE"}');
ok(r.status === 403 && deleteCalls === 0, 'refresh-only token without amr: refused');
reset(); r = await call(fresh(), '{"confirm":"DELETE","userId":"someone-else"}');
ok(r.status === 200 && deleteCalls === 1 && deletedId === 'acct-1', 'fresh sign-in + confirmation deletes only the Auth-resolved account');
reset(); authUser = null; r = await call(fresh(), '{"confirm":"DELETE"}');
ok(r.status === 401 && deleteCalls === 0, 'unverifiable token: refused before any deletion');
reset(); let statuses = [];
for (let i = 0; i < 7; i++) statuses.push((await call(jwt({ sub: 'x' }), '{"confirm":"DELETE"}')).status);
ok(statuses.slice(0, 5).every((s) => s === 403) && statuses[5] === 429 && deleteCalls === 0, 'repeated attempts are rate limited');
authUser = { id: 'acct-2' }; r = await call(fresh(), '{"confirm":"DELETE"}');
ok(r.status === 200 && deletedId === 'acct-2', 'rate limit is per account');

// ---- client wiring ----
ok(/body: JSON\.stringify\(\{ confirm: "DELETE" \}\)/.test(clientSource), 'client sends the confirmation in the request body');
ok(/signIn\(session\.user\.email, deletePassword\)[\s\S]{0,650}deleteAccount\(fresh\)/.test(uiSource), 'UI re-authenticates with the password before deleting');
ok(/disabled=\{busy \|\| deleteConfirmation !== "DELETE" \|\| !deletePassword\}/.test(uiSource), 'delete button needs typed DELETE and a password');

console.log(`v108 account deletion hardening smoke test passed: ${n}/${n} assertions.`);
console.log(`SUITE PASS: ${n}/${n}`);
