import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const api = await readFile(new URL('../src/features/saved-conversations-api.ts', import.meta.url), 'utf8');
const sourceValidation = await readFile(new URL('../src/features/chat/source-validation.ts', import.meta.url), 'utf8');
const ui = await readFile(new URL('../src/components/SavedConversations.tsx', import.meta.url), 'utf8');
const hook = await readFile(new URL('../src/features/chat/use-zakaria-chat.ts', import.meta.url), 'utf8');
const migration = await readFile(new URL('../supabase/migrations/20261022180000_add_private_user_profiles_and_saved_chats.sql', import.meta.url), 'utf8');
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }

check('API provides list, save, and individual delete operations', () => {
  assert.match(api, /export async function listSavedConversations/);
  assert.match(api, /export async function saveConversation/);
  assert.match(api, /export async function deleteSavedConversation/);
});
check('requests include the public API key and signed-in bearer token', () => {
  assert.match(api, /apikey: key/);
  assert.match(api, /Authorization: `Bearer \$\{session\.access_token\}`/);
});
check('saved conversations are capped to 20 listed records and 100 messages each', () => {
  assert.match(api, /MAX_SAVED_CONVERSATIONS = 20/);
  assert.match(api, /MAX_SAVED_MESSAGES = 100/);
  assert.match(api, /slice\(-MAX_SAVED_MESSAGES\)/);
});
check('only completed user/assistant messages are saved', () => {
  assert.match(api, /message\.status === "live" \|\| message\.status === "demo"/);
  assert.match(api, /MAX_MESSAGE_LENGTH = 2_000/);
});
check('saved conversations reuse the shared Qur’an source validator', () => {
  assert.match(api, /parseChatSourceMeta.*source-validation\.ts/);
  assert.match(sourceValidation, /url\.hostname === "api\.alquran\.cloud"/);
  assert.match(sourceValidation, /ALQURAN_AYAH_PATH\.test\(url\.pathname\)/);
});
check('shared source validator restricts hadith metadata to supported Sunnah.com collection paths', () => {
  assert.match(sourceValidation, /url\.hostname === "sunnah\.com"/);
  assert.match(sourceValidation, /SUNNAH_HADITH_PATH\.test\(url\.pathname\)/);
  assert.match(sourceValidation, /value\.sourceKind === "hadith"/);
  assert.match(sourceValidation, /value\.verificationScope === "retrieval-only"/);
});
check('UI supports explicit save, load, and delete with replacement/deletion confirmation', () => {
  assert.match(ui, /Save current chat/);
  assert.match(ui, /onLoad\(item\.messages\)/);
  assert.match(ui, /deleteSavedConversation\(session, id, ticket\.controller\.signal\)/);
  assert.match(ui, /window\.confirm/);
});
check('loading a saved chat invalidates stale in-flight responses', () => {
  assert.match(hook, /const replaceConversation = useCallback/);
  assert.match(hook, /requestGenerationRef\.current \+= 1/);
  assert.match(hook, /setIsLoading\(false\)/);
});
check('saved tables use row-level security and auth.uid-scoped policies', () => {
  assert.match(migration, /ALTER TABLE public\.saved_conversations ENABLE ROW LEVEL SECURITY/);
  assert.match(migration, /USING \(auth\.uid\(\) = user_id\)/);
  assert.match(migration, /WITH CHECK \(auth\.uid\(\) = user_id\)/);
});

check('source links must remain canonical after conversation persistence and reload', () => {
  assert.match(sourceValidation, /sourceUrl !== url\.toString\(\)/);
  assert.match(api, /parseSource\(item\.source\)/);
});

console.log(`\n${passed}/${passed} saved-conversation source-safety smoke assertions passed.`);
console.log('Scope: source-structure smoke checks only; this does NOT prove database migration, RLS, browser UI, or Supabase API behavior works in a deployed project.');
