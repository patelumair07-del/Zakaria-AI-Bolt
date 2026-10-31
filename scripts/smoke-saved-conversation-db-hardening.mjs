import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../supabase/migrations/20261024160000_harden_saved_conversations.sql', import.meta.url), 'utf8');
const baseMigration = await readFile(new URL('../supabase/migrations/20261022180000_add_private_user_profiles_and_saved_chats.sql', import.meta.url), 'utf8');
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }

check('hardening migration is additive and does not disable row-level security', () => {
  assert.match(migration, /CREATE OR REPLACE FUNCTION public\.validate_saved_conversation_and_touch_updated_at/);
  assert.doesNotMatch(migration, /DISABLE ROW LEVEL SECURITY/i);
  assert.match(baseMigration, /ALTER TABLE public\.saved_conversations ENABLE ROW LEVEL SECURITY/);
});
check('database limits saved messages to an array of at most 100 entries', () => {
  assert.match(migration, /jsonb_typeof\(NEW\.messages\) IS DISTINCT FROM 'array'/);
  assert.match(migration, /jsonb_array_length\(NEW\.messages\) > 100/);
});
check('database limits serialized saved-conversation payload size', () => {
  assert.match(migration, /octet_length\(NEW\.messages::text\) > 250000/);
});
check('database validates message role, content, status, id, and timestamp', () => {
  for (const pattern of [
    /item ->> 'role' NOT IN \('user', 'assistant'\)/,
    /char_length\(btrim\(item ->> 'content'\)\) NOT BETWEEN 1 AND 2000/,
    /item ->> 'status' NOT IN \('demo', 'live'\)/,
  ]) {
    assert.match(migration, pattern);
  }
  assert.match(migration, /char_length\(item ->> 'id'\) NOT BETWEEN 1 AND 120/);
  assert.match(migration, /jsonb_typeof\(item -> 'timestamp'\) IS DISTINCT FROM 'number'/);
});
check('database rejects unexpected message keys to prevent arbitrary metadata storage', () => {
  assert.match(migration, /item - ARRAY\['id', 'role', 'content', 'status', 'timestamp', 'source'\]::text\[\] <> '\{\}'::jsonb/);
});
check('Qur’an and hadith source objects reject fields outside their allowlists', () => {
  assert.match(migration, /item -> 'source' - ARRAY\['sourceKind', 'reference', 'translation', 'language', 'retrievalProvider', 'verificationScope', 'sourceUrl'\]::text\[\] <> '\{\}'::jsonb/);
  assert.match(migration, /item -> 'source' - ARRAY\['sourceKind', 'reference', 'retrievalProvider', 'verificationScope', 'sourceUrl', 'hadithGrade'\]::text\[\] <> '\{\}'::jsonb/);
});
check('database rejects non-object source metadata and touches updated_at automatically', () => {
  assert.match(migration, /item \? 'source' AND jsonb_typeof\(item -> 'source'\) IS DISTINCT FROM 'object'/);
  assert.match(migration, /NEW\.updated_at := now\(\)/);
  assert.match(migration, /BEFORE UPDATE ON public\.user_profiles/);
  assert.match(migration, /BEFORE INSERT OR UPDATE ON public\.saved_conversations/);
});
check('Qur’an source metadata is constrained to the exact alquran.cloud translation path', () => {
  assert.match(migration, /sourceKind' = 'quran-translation'/);
  assert.match(migration, /sourceUrl' !~ '\^https:\/\/api\\\.alquran\\\.cloud\/v1\/ayah/);
  assert.match(migration, /retrievalProvider' IS DISTINCT FROM 'alquran\.cloud'/);
  assert.match(migration, /jsonb_typeof\(item -> 'source' -> 'sourceUrl'\) IS DISTINCT FROM 'string'/);
  assert.match(migration, /verificationScope' IS DISTINCT FROM 'retrieval-only'/);
});
check('hadith source metadata is constrained to supported Sunnah.com collection-number paths', () => {
  assert.match(migration, /sourceKind' = 'hadith'/);
  assert.match(migration, /sourceUrl' !~ '\^https:\/\/sunnah\\\.com\/\(bukhari\|muslim\|abudawud\|tirmidhi\|nasai\|ibnmajah\)/);
  assert.match(migration, /retrievalProvider' IS DISTINCT FROM 'sunnah\.com'/);
  assert.match(migration, /jsonb_typeof\(item -> 'source' -> 'sourceUrl'\) IS DISTINCT FROM 'string'/);
});
check('hadith grade metadata is bounded and must be a string when present', () => {
  assert.match(migration, /hadithGrade/);
  assert.match(migration, /char_length\(btrim\(item -> 'source' ->> 'hadithGrade'\)\) NOT BETWEEN 1 AND 240/);
  assert.match(migration, /jsonb_typeof\(item -> 'source' -> 'hadithGrade'\) IS DISTINCT FROM 'string'/);
});
check('trigger function execution is not granted to client roles', () => {
  assert.match(migration, /REVOKE ALL ON FUNCTION public\.validate_saved_conversation_and_touch_updated_at\(\) FROM PUBLIC, anon, authenticated/);
});
check('PL/pgSQL conditional blocks have required semicolon terminators', () => {
  assert.doesNotMatch(migration, /\bEND IF(?!;)/, 'every PL/pgSQL END IF must end with a semicolon');
});

console.log(`\n${passed}/${passed} saved-conversation database-hardening assertions passed.`);
console.log('Scope: SQL source-structure checks only; execute and test the migration in a dedicated non-production Supabase project before release.');
