import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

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
  const rateLimit = staging.indexOf("const rateLimitResult = await checkRateLimit(userId);");
  assert.ok(verify >= 0 && rateLimit > verify, "rate limiting must only run after a verified account ID is returned");
  assert.match(staging, /if \(!userId\) \{/);
});

test("staging provider is hard-disabled in source regardless of environment secrets", async () => {
  const staging = await read("../supabase/functions/zakaria-ai-chat-staging/index.ts");
  assert.match(staging, /const STAGING_PROVIDER_ENABLED = false;/);
  assert.match(staging, /STAGING_PROVIDER_ENABLED \? Deno\.env\.get\("ZAKARIA_AI_PROVIDER_KEY"\) : undefined/);
});
