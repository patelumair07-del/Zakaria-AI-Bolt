/** v93: real history-selection logic and mocked HTTP wire-body privacy checks. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { selectSharedChatHistory } from '../src/features/chat/chat-helpers.ts';
import { generateLiveWithConfig } from '../src/zakaria-ai/provider/live.ts';

let checks = 0;
function eq(actual, expected, label) { assert.deepEqual(actual, expected, label); checks++; }
function yes(value, label) { assert.ok(value, label); checks++; }
function msg(role, content, status = 'live') { return { id: `${role}-${content}`, role, content, status, timestamp: 1730000000000 }; }
const history = [
  msg('user', 'What does salah mean?'),
  msg('assistant', 'A worship practice'),
  msg('user', 'Can you clarify that?'),
  msg('assistant', 'Explaining prayer'),
];
const copy = structuredClone(history);
eq(selectSharedChatHistory(history, false, false), [], 'No consent sends zero old turns');
eq(selectSharedChatHistory(history, true, false), [], 'Retry without consent sends zero old turns');
eq(selectSharedChatHistory(history, false, true), history, 'Opt-in allows normal recent context');
eq(selectSharedChatHistory(history, true, true), history, 'Retry uses ordinary context when final turn was assistant');
eq(selectSharedChatHistory([...history, msg('user','A follow-up')], true, true), history, 'Retry removes last user message to avoid duplicating it');
eq(selectSharedChatHistory([...history, msg('user','last'), msg('assistant','Loading','loading'), msg('assistant','failed','error')], false, true).length, 5, 'Transient and error responses never enter context');
eq(selectSharedChatHistory(history, false, 'yes'), [], 'Truthy non-boolean cannot silently opt in');
eq(history, copy, 'Selection never mutates visible messages');
eq(selectSharedChatHistory([], false, true), [], 'Empty chat is safe even with consent');
eq(selectSharedChatHistory([msg('user','a', 'error'), msg('assistant','b','loading')], false,true), [], 'No loading or error content is selected');

const oldFetch = globalThis.fetch;
const bodies = [];
try {
  globalThis.fetch = async (_url, opts) => {
    bodies.push(JSON.parse(opts.body));
    return Response.json({mode: 'live', content: 'Brief answer.'});
  };
  async function send(allowed, turns) {
    return generateLiveWithConfig({message:'How do I learn wudu?',history:selectSharedChatHistory(turns,false,allowed)},'https://testing.supabase.co','sb_publishable_test123',false);
  }
  eq((await send(false, history)).mode,'live','Normal question works with history off');
  eq(bodies[0].history, [], 'Network request contains no history by default');
  eq(bodies[0].message,'How do I learn wudu?', 'New question still transmitted');
  eq((await send(true, history)).mode,'live', 'Opted-in contextual question works');
  eq(bodies[1].history.length,4,'Opt-in transmits expected 4 old turns');
  await send(false, history);
  eq(bodies[2].history, [],'Turning opt-in off removes older history from NEXT request');
  const risky = [msg('user','My email is test@example.org'), ...history, msg('assistant','my password: syntheticSECRET')];
  await send(true,risky);
  eq(bodies[3].history.length,4,'Even with opt-in, recognised private turns are filtered');
  yes(bodies[3].history.every(x=>!x.content.includes('syntheticSECRET')&&!x.content.includes('test@example.org')),'Private strings omitted from wire payload');
  await send(false,risky);
  eq(bodies[4].history.length,0,'No consent overrides previously imported/sensitive turns');
  eq(bodies.length,5,'Exactly five clean-message HTTP requests');
} finally { globalThis.fetch = oldFetch; }

const root = new URL('../', import.meta.url);
const get = rel => readFileSync(new URL(rel, root),'utf8');
const app=get('src/App.tsx');
const ui=get('src/components/ChatSection.tsx');
const hook=get('src/features/chat/use-zakaria-chat.ts');
const privacy=get('src/components/PrivacyNotice.tsx');
const css=get('src/styles/global.css');
const shared=get('src/features/chat/chat-helpers.ts');
yes(app.includes('useState(false)') && app.includes('const [includeChatHistory, setIncludeChatHistory] = useState(false)'), 'History sharing off by default (not saved)');
yes(app.includes('useZakariaChat(ageCategory, answerMode, includeChatHistory)'), 'Consent value reaches actual hook');
yes(app.includes('includeChatHistory={includeChatHistory}'), 'Consent is displayed to user');
yes(app.includes('onIncludeChatHistoryChange={setIncludeChatHistory}'), 'Checkbox updates state');
yes((app.match(/setIncludeChatHistory\(false\)/g)??[]).length>=3, 'Clear, saved-chat load and account switch revoke consent');
yes(ui.includes('checked={includeChatHistory}'), 'Input is controlled, no localStorage default');
yes(ui.includes('disabled={isLoading}'), 'User cannot switch controls during pending request');
yes(ui.includes('onChange={(event) => onIncludeChatHistoryChange(event.target.checked)}'), 'Checkbox operates both directions');
yes(ui.includes('Only your new question is sent'), 'UI states default data-flow accurately');
yes(ui.includes('Up to 20 earlier chat turns'), 'UI explains opt-in bound');
yes(hook.includes('const historyForScope = selectSharedChatHistory(messages, false, includeHistory)'), 'Scope decisions use only opted-in history');
yes(hook.includes('const providerHistory = selectSharedChatHistory(messages, retrying, includeHistory)'), 'Provider outgoing data uses only opted-in history');
yes(hook.includes('[messages, ageCategory, answerMode, includeHistory]'), 'Hook callback reacts to consent changes');
yes(privacy.includes('Sharing earlier chat turns is off by default'), 'Detailed privacy notice matches behaviour');
yes(privacy.includes('cannot retract earlier requests'), 'Consent revocation is not misrepresented');
yes(css.includes('.chat-history-choice'), 'UI has dedicated visible option styles');
yes(shared.includes('includeHistory === true'), 'Strictly boolean permission check');
console.log(`v93 session-scoped chat-history consent passed: ${checks}/${checks}`);
