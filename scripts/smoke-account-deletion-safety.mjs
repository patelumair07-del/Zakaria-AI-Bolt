import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const edge = await readFile(new URL('../supabase/functions/zakaria-account-delete/index.ts', import.meta.url), 'utf8');
const client = await readFile(new URL('../src/features/account-api.ts', import.meta.url), 'utf8');
const ui = await readFile(new URL('../src/components/AccountPanel.tsx', import.meta.url), 'utf8');
const config = await readFile(new URL('../supabase/config.toml', import.meta.url), 'utf8');
const migration = await readFile(new URL('../supabase/migrations/20261022180000_add_private_user_profiles_and_saved_chats.sql', import.meta.url), 'utf8');
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }

check('account deletion endpoint only accepts POST plus preflight', () => {
  assert.match(edge, /req\.method !== "POST"/);
  assert.match(edge, /req\.method === "OPTIONS"/);
});
check('endpoint requires a bearer token and verifies it with Supabase Auth', () => {
  assert.match(edge, /authorization\.match\(\/\^Bearer/);
  assert.match(edge, /auth\.getUser\(tokenMatch\[1\]\)/);
});
check('endpoint never trusts a caller-supplied user ID', () => {
  assert.match(edge, /admin\.deleteUser\(data\.user\.id\)/);
  assert.doesNotMatch(edge, /await req\.json\(\)/);
  assert.doesNotMatch(edge, /body\.user_id/);
});
check('service-role key is read server-side only and missing configuration fails closed', () => {
  assert.match(edge, /Deno\.env\.get\("SUPABASE_SERVICE_ROLE_KEY"\)/);
  assert.match(edge, /if \(!supabaseUrl \|\| !anonKey \|\| !serviceRoleKey\)/);
  assert.match(edge, /}, 503\)/);
});
check('Supabase gateway JWT verification is enabled for account deletion', () => {
  assert.match(config, /\[functions\.zakaria-account-delete\][\s\S]*?verify_jwt = true/);
});
check('client sends only the current access token and clears local session only after confirmation', () => {
  assert.match(client, /functions\/v1\/zakaria-account-delete/);
  assert.match(client, /Authorization: `Bearer \$\{session\.access_token\}`/);
  assert.match(client, /success !== true/);
});
check('UI requires typing DELETE and warns that data deletion has limits', () => {
  assert.match(ui, /deleteConfirmation !== "DELETE"/);
  assert.match(ui, /Type DELETE to confirm/);
  assert.match(ui, /ACCOUNT_DELETION_WARNING/);
  assert.match(ui, /ACCOUNT_DELETION_SUCCESS/);
  assert.doesNotMatch(ui, /profile and saved conversations are deleted with the account/);
});
check('database deletion cascades user-owned records and keeps row-level security enabled', () => {
  assert.match(migration, /REFERENCES auth\.users \(id\) ON DELETE CASCADE/);
  assert.match(migration, /ALTER TABLE public\.user_profiles ENABLE ROW LEVEL SECURITY/);
  assert.match(migration, /ALTER TABLE public\.saved_conversations ENABLE ROW LEVEL SECURITY/);
  assert.match(migration, /display_name text NOT NULL/);
  assert.doesNotMatch(migration, /age_band|gender text|date_of_birth|home_address/);
});

console.log(`\n${passed}/${passed} account-deletion source-safety smoke assertions passed.`);
console.log('Scope: source-structure smoke checks only; this does NOT prove a deployed Edge Function, Supabase Auth, or database cascade works.');
