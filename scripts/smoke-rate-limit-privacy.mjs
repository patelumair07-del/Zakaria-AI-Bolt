import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getClientIdentifier, hashClientIdentifier } from "../supabase/functions/_shared/client-identifier.ts";

const functionSource = await readFile(new URL("../supabase/functions/zakaria-ai-chat/index.ts", import.meta.url), "utf8");
const migration = await readFile(new URL("../supabase/migrations/20261024170000_privacy_harden_rate_limit_identifiers.sql", import.meta.url), "utf8");
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }
async function asyncCheck(name, fn) { await fn(); passed += 1; console.log(`PASS ${name}`); }

check("proxy IP headers are untrusted by default", () => {
  assert.equal(getClientIdentifier(new Request("https://example.test", { headers: { "x-forwarded-for": "203.0.113.4, 10.0.0.1" } })), null);
  assert.equal(getClientIdentifier(new Request("https://example.test", { headers: { "x-real-ip": "2001:db8::1" } })), null);
  assert.equal(getClientIdentifier(new Request("https://example.test")), null);
});
check("explicitly trusted proxy forwarding-header value is extracted and bounded", () => {
  assert.equal(getClientIdentifier(new Request("https://example.test", { headers: { "x-forwarded-for": "203.0.113.4, 10.0.0.1" } }), true), null);
  assert.equal(getClientIdentifier(new Request("https://example.test", { headers: { "x-forwarded-for": "x".repeat(257) } }), true), null);
});
check("explicitly trusted real-ip fallback is bounded", () => {
  assert.equal(getClientIdentifier(new Request("https://example.test", { headers: { "x-real-ip": "2001:db8::1" } }), true), "2001:db8::1");
});
await asyncCheck("stored rate-limit identifier is a fixed-length keyed HMAC, not the raw IP", async () => {
  const raw = "203.0.113.4";
  const id = await hashClientIdentifier(raw, "server-only-secret-value-that-is-long-enough");
  assert.match(id ?? "", /^ip-hmac-v1:[a-f0-9]{64}$/);
  assert.ok(!id?.includes(raw));
});
await asyncCheck("HMAC is stable for the same key and client but changes for another client", async () => {
  const secret = "server-only-secret-value-that-is-long-enough";
  const first = await hashClientIdentifier("203.0.113.4", secret);
  assert.equal(await hashClientIdentifier("203.0.113.4", secret), first);
  assert.notEqual(await hashClientIdentifier("203.0.113.5", secret), first);
});
await asyncCheck("missing/weak server secret and empty identifier fail closed", async () => {
  assert.equal(await hashClientIdentifier("203.0.113.4", ""), null);
  assert.equal(await hashClientIdentifier("203.0.113.4", "tiny"), null);
  assert.equal(await hashClientIdentifier("  ", "server-only-secret-value-that-is-long-enough"), null);
});
check("Edge Function hashes the IP before invoking the database rate limiter", () => {
  assert.match(functionSource, /hashClientIdentifier\(rawClientId, supabaseServiceKey\)/);
  assert.match(functionSource, /ZAKARIA_TRUST_PROXY_IP_HEADERS.*=== "true"/);
  assert.match(functionSource, /getClientIdentifier\(req, trustProxyIpHeaders\)/);
  assert.match(functionSource, /checkRateLimit\(clientId\)/);
  assert.doesNotMatch(functionSource, /checkRateLimit\(rawClientId\)/);
});
check("untrusted or unhashable client identifiers fail closed before request-body parsing", () => {
  const missingIdGuard = functionSource.indexOf('if (!clientId)');
  const bodyReader = functionSource.indexOf('readBoundedJsonRequest(req, MAX_TOTAL_PAYLOAD_BYTES)');
  assert.ok(missingIdGuard >= 0 && bodyReader > missingIdGuard);
  assert.match(functionSource.slice(missingIdGuard, bodyReader), /return jsonResponse\([\s\S]*?503/);
});
check("database rate limiting happens before parsing or forwarding user content", () => {
  const rateLimit = functionSource.indexOf('checkRateLimit(clientId)');
  const bodyReader = functionSource.indexOf('readBoundedJsonRequest(req, MAX_TOTAL_PAYLOAD_BYTES)');
  const providerCall = functionSource.indexOf('fetch(GROQ_ENDPOINT');
  assert.ok(rateLimit >= 0 && bodyReader > rateLimit && providerCall > bodyReader);
  assert.doesNotMatch(functionSource, /console\.(?:log|info|debug)\([^\n]*(?:message|history|content)/i);
});
check("database accepts IP-HMAC and account-HMAC identifiers while rejecting raw identifiers", () => {
  assert.match(migration, /\^\(ip\|account\)-hmac-v1:\[0-9a-f\]\{64\}\$/);
  assert.match(migration, /DELETE FROM public\.rate_limit_windows\s+WHERE identifier !~/);
  assert.match(migration, /valid pseudonymous rate-limit identifier/);
});
check("database explicitly rejects null identifiers and malformed time buckets", () => {
  assert.match(migration, /p_identifier IS NULL OR p_identifier !~/);
  assert.match(migration, /p_window_start IS NULL[\s\S]*?p_window_start % 60000 <> 0/);
  assert.match(migration, /p_window_start > floor\(extract\(epoch FROM clock_timestamp\(\)\) \* 1000\)::bigint \+ 60000/);
});
check("rate-limit rows use indexed, bounded cleanup", () => {
  assert.match(migration, /CREATE INDEX IF NOT EXISTS rate_limit_windows_window_start_idx/);
  assert.match(migration, /SELECT ctid[\s\S]*?ORDER BY window_start[\s\S]*?LIMIT 500[\s\S]*?DELETE FROM public\.rate_limit_windows AS target/);
});
check("RPC remains unavailable to anonymous/authenticated client roles", () => {
  assert.match(migration, /REVOKE EXECUTE ON FUNCTION public\.increment_rate_limit\(text, bigint\) FROM PUBLIC, anon, authenticated/);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.increment_rate_limit\(text, bigint\) TO service_role/);
});

console.log(`\n${passed}/${passed} rate-limit privacy hardening assertions passed.`);
console.log("Scope: cryptographic helper and SQL source checks only; deploy and test the migration with the matching Edge Function in non-production before release.");
