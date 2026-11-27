import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { hashAccountIdentifier } from "../supabase/functions/zakaria-ai-chat/transport.ts";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("staging handler is byte-identical to the reviewed main handler except for its provider-off gate", async () => {
  const [main, staging] = await Promise.all([
    read("../supabase/functions/zakaria-ai-chat/index.ts"),
    read("../supabase/functions/zakaria-ai-chat-staging/index.ts"),
  ]);
  const original = '  const providerKey = Deno.env.get("ZAKARIA_AI_PROVIDER_KEY");';
  const staged = [
    "  const STAGING_PROVIDER_ENABLED = false; // Keep disabled until separate provider and cost approval.",
    '  const providerKey = STAGING_PROVIDER_ENABLED ? Deno.env.get("ZAKARIA_AI_PROVIDER_KEY") : undefined;',
  ].join("\n");
  assert.equal(main.split(original).length, 2, "main provider declaration must be unique");
  assert.equal(staging, main.replace(original, staged), "staging must not drift from the reviewed auth, rate-limit, validation and response handler");
});

test("staging transport implementation exactly matches the reviewed bounded transport", async () => {
  const [main, staging] = await Promise.all([
    read("../supabase/functions/zakaria-ai-chat/transport.ts"),
    read("../supabase/functions/zakaria-ai-chat-staging/transport.ts"),
  ]);
  assert.equal(staging, main);
});

test("both function slugs explicitly use handler-owned Supabase Auth verification", async () => {
  const config = await read("../supabase/config.toml");
  assert.match(config, /\[functions\.zakaria-ai-chat\]\s+verify_jwt\s*=\s*false/m);
  assert.match(config, /\[functions\.zakaria-ai-chat-staging\]\s+verify_jwt\s*=\s*false/m);
});

test("account verification rejects anonymous users before account-based rate limiting", async () => {
  const staging = await read("../supabase/functions/zakaria-ai-chat-staging/index.ts");
  assert.match(staging, /auth\.getUser\(match\[1\]\)/);
  assert.match(staging, /user\.is_anonymous/);
  const verify = staging.indexOf("const userId = await verifiedAccountId(req);");
  const hash = staging.indexOf("const rateLimitIdentifier = await hashAccountIdentifier(userId, supabaseServiceKey);");
  const rateLimit = staging.indexOf("const rateLimitResult = await checkRateLimit(rateLimitIdentifier);");
  assert.ok(verify >= 0 && hash > verify && rateLimit > hash, "the verified account must be pseudonymised before rate limiting");
  assert.match(staging, /if \(!userId\) \{/);
  assert.doesNotMatch(staging, /checkRateLimit\(userId\)/);
});

test("staging provider is hard-disabled in source regardless of environment secrets", async () => {
  const staging = await read("../supabase/functions/zakaria-ai-chat-staging/index.ts");
  assert.match(staging, /const STAGING_PROVIDER_ENABLED = false;/);
  assert.match(staging, /STAGING_PROVIDER_ENABLED \? Deno\.env\.get\("ZAKARIA_AI_PROVIDER_KEY"\) : undefined/);
});


test("account rate-limit identifiers are keyed, namespaced and never stored as raw UUIDs", async () => {
  const userId = "123e4567-e89b-42d3-a456-426614174000";
  const secret = "server-side-test-secret-value-that-is-long-enough";
  const hashed = await hashAccountIdentifier(userId, secret);
  assert.match(hashed ?? "", /^account-hmac-v1:[0-9a-f]{64}$/);
  assert.equal(await hashAccountIdentifier(userId, secret), hashed);
  assert.notEqual(await hashAccountIdentifier("123e4567-e89b-42d3-a456-426614174001", secret), hashed);
  assert.equal(hashed?.includes(userId), false);
  assert.equal(await hashAccountIdentifier("not-a-uuid", secret), null);
  assert.equal(await hashAccountIdentifier(userId, "short"), null);
});

test("handler hashes verified account IDs before calling the shared rate-limit RPC", async () => {
  const main = await read("../supabase/functions/zakaria-ai-chat/index.ts");
  const verify = main.indexOf("const userId = await verifiedAccountId(req);");
  const hash = main.indexOf("const rateLimitIdentifier = await hashAccountIdentifier(userId, supabaseServiceKey);");
  const rateLimit = main.indexOf("const rateLimitResult = await checkRateLimit(rateLimitIdentifier);");
  assert.ok(verify >= 0 && hash > verify && rateLimit > hash);
  assert.doesNotMatch(main, /checkRateLimit\(userId\)/);
});

test("rate-limit migration preserves HMAC-only keys, minute windows and two-minute retention", async () => {
  const sql = await read("../supabase/migrations/20261126180500_bounded_rate_limit_retention.sql");
  assert.match(sql, /\^\(ip\|account\)-hmac-v1:\[0-9a-f\]\{64\}\$/);
  assert.match(sql, /p_window_start % 60000 <> 0/);
  assert.match(sql, /p_window_start > floor\(extract\(epoch FROM clock_timestamp\(\)\) \* 1000\)::bigint \+ 60000/);
  assert.match(sql, /window_start < p_window_start - 120000/);
  assert.match(sql, /LIMIT 500/);
  assert.match(sql, /SET search_path TO 'pg_catalog', 'public'/);
  assert.doesNotMatch(sql, /86400000|length\(p_identifier\) < 1/);
});
