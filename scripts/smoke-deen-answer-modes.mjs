import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEEN_ANSWER_MODES, isDeenAnswerMode } from '../src/features/chat/answer-mode.ts';

const root = new URL('../', import.meta.url);
const app = await readFile(new URL('src/App.tsx', root), 'utf8');
const chat = await readFile(new URL('src/components/ChatSection.tsx', root), 'utf8');
const hook = await readFile(new URL('src/features/chat/use-zakaria-chat.ts', root), 'utf8');
const provider = await readFile(new URL('src/zakaria-ai/provider/live.ts', root), 'utf8');
const edge = await readFile(new URL('supabase/functions/zakaria-ai-chat/index.ts', root), 'utf8');
const css = await readFile(new URL('src/styles/global.css', root), 'utf8');
const contract = await readFile(new URL('src/features/chat/answer-mode.ts', root), 'utf8');
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }

check('offers exactly three distinct learning modes', () => {
  assert.deepEqual(DEEN_ANSWER_MODES.map((mode) => mode.id), ['clear', 'study', 'scholar-prep']);
  assert.equal(new Set(DEEN_ANSWER_MODES.map((mode) => mode.label)).size, 3);
});
check('accepts only supported mode identifiers', () => {
  for (const mode of ['clear', 'study', 'scholar-prep']) assert.equal(isDeenAnswerMode(mode), true);
  for (const mode of ['fatwa', 'admin', '', null, 1]) assert.equal(isDeenAnswerMode(mode), false);
});
check('defaults to clear answer mode in the app', () => assert.match(app, /useState<DeenAnswerMode>\("clear"\)/));
check('passes selected mode from app into chat component and hook', () => {
  assert.match(app, /useZakariaChat\(ageCategory, answerMode, includeChatHistory\)/);
  assert.match(app, /onAnswerModeChange=\{setAnswerMode\}/);
});
check('renders accessible answer-mode buttons with selected state', () => {
  assert.match(chat, /role="group" aria-label=\{copy\.answerStyleLabel\}/);
  assert.match(chat, /aria-pressed=\{answerMode === mode\.id\}/);
  assert.match(chat, /onClick=\{\(\) => onAnswerModeChange\(mode\.id\)\}/);
});
check('describes modes as presentation choices rather than religious authority', () => {
  assert.match(contract, /presentation preference, not a religious authority setting/);
});
check('forwards answer mode through the provider request', () => assert.match(provider, /answerMode: request\.answerMode/));
check('does not send answer mode during ambiguous safeguarding checks', () => assert.match(hook, /answerMode: secondarySafetyCheck \? undefined : answerMode/));
check('server accepts only the three declared answer modes', () => {
  assert.match(edge, /const validAnswerModes = \["clear", "study", "scholar-prep"\]/);
  assert.match(edge, /Invalid answer mode/);
});
check('study mode requires plain-language terms and a short recap', () => {
  assert.match(edge, /DEEN LEARNING MODE: STUDY TOGETHER/);
  assert.match(edge, /Define Arabic terms in plain English/);
  assert.match(edge, /end with a brief recap or one reflection question/);
});
check('scholar-prep mode cannot override personal-fatwa escalation or claim contact', () => {
  assert.ok(edge.indexOf('if (requiresScholarEscalation(message))') < edge.indexOf('const answerModeContext ='));
  assert.match(edge, /Do not decide a personal fatwa, claim to contact a scholar/);
});
check('clear mode requires directness, context and transparent uncertainty', () => {
  assert.match(edge, /DEEN LEARNING MODE: CLEAR ANSWER/);
  assert.match(edge, /state uncertainty honestly/);
});
check('responsive styles collapse mode cards on narrow screens', () => {
  assert.match(css, /@media \(max-width: 520px\)[\s\S]*?\.deen-mode-options \{ grid-template-columns: 1fr; \}/);
});

console.log(`\nPASS: ${passed}/13 Deen answer-mode assertions`);
