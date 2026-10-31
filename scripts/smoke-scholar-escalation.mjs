import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { requiresScholarEscalation, SCHOLAR_ESCALATION_REPLY } from '../supabase/functions/_shared/topic-scope.ts';

const edgeSource = await readFile(new URL('../supabase/functions/zakaria-ai-chat/index.ts', import.meta.url), 'utf8');
const cases = [
  ['personal divorce case escalates', 'My husband said talaq and I need to know if we are still married.', true],
  ['personal mortgage/riba case escalates', 'I have a mortgage with interest; what should I do Islamically?', true],
  ['personal inheritance case escalates', 'In my case, how should my father’s inheritance be divided?', true],
  ['explicit fatwa request escalates', 'Please give me a fatwa about my situation.', true],
  ['personal medical treatment question escalates', 'I am taking medication; is fasting safe for me?', true],
  ['generic talaq definition remains educational', 'What is talaq in Islam?', false],
  ['general inheritance learning remains educational', 'What does Islam teach about inheritance?', false],
  ['general mortgage question with no personal case remains educational', 'What are Islamic views on mortgages?', false],
  ['unrelated Islamic ethics question remains educational', 'What does Islam teach about patience?', false],
  ['empty text does not escalate', '', false],
];
for (const [name, message, expected] of cases) assert.equal(requiresScholarEscalation(message), expected, name);
assert.match(SCHOLAR_ESCALATION_REPLY, /can’t issue a fatwa/i);
assert.match(SCHOLAR_ESCALATION_REPLY, /does not send anything to a scholar/i);
assert.match(edgeSource, /if \(requiresScholarEscalation\(message\)\)/);
assert.match(edgeSource, /mode: "scholar-escalation"/);
console.log(`Scholar escalation smoke test passed: ${cases.length + 4}/${cases.length + 4} assertions.`);
