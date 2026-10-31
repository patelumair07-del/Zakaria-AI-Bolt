import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateReviewEditDraft } from '../src/features/review-proposals-api.ts';
const root = new URL('../', import.meta.url);
const read = async (name) => readFile(new URL(name, root), 'utf8');
const [migration, smoke, api, ui] = await Promise.all([
  read('supabase/migrations/20261027180000_guard_review_history_and_edit_drafts.sql'),
  read('scripts/postgres-migration-smoke.sql'),
  read('src/features/review-proposals-api.ts'),
  read('src/components/ReviewerQueue.tsx'),
]);
let n = 0;
function check(name, f) { f(); ++n; console.log('PASS ' + name); }
const good = 'A proposed alternative answer requiring independent checking.';
check('accepts valid trimmed draft', () => assert.equal(validateReviewEditDraft(`  ${good}  `, '').proposed_text, good));
check('accepts null rationale', () => assert.equal(validateReviewEditDraft(good, null).rationale, null));
check('accepts absent rationale', () => assert.equal(validateReviewEditDraft(good, undefined).rationale, null));
check('trims rationale', () => assert.equal(validateReviewEditDraft(good, '  Compare Arabic wording.  ').rationale, 'Compare Arabic wording.'));
check('accepts 20 characters exactly', () => assert.equal(validateReviewEditDraft('a'.repeat(20), null).proposed_text.length, 20));
check('accepts 5000 characters exactly', () => assert.equal(validateReviewEditDraft('a'.repeat(5000), null).proposed_text.length, 5000));
check('accepts rationale of 1500 characters', () => assert.equal(validateReviewEditDraft(good, 'r'.repeat(1500)).rationale.length, 1500));
for (const [name, text] of [
  ['empty', ''], ['whitespace', ' '.repeat(32)], ['19 characters', 'a'.repeat(19)],
  ['5001 characters', 'a'.repeat(5001)], ['non-string object', {}], ['null', null],
  ['array', ['draft']], ['number', 23], ['unicode-short', 'و'.repeat(19)],
]) check('rejects ' + name + ' suggested wording', () => assert.throws(() => validateReviewEditDraft(text, null), /Proposed wording/));
for (const [name, rationale] of [
  ['non-text rationale', {}], ['array rationale', []], ['overlong rationale', 'a'.repeat(1501)],
]) check('rejects ' + name, () => assert.throws(() => validateReviewEditDraft(good, rationale), /Editorial rationale/));
check('private schema has reviewer membership gate on SELECT', () => assert.match(migration, /POLICY "Only active reviewers can read private edit drafts"[\s\S]*?FOR SELECT TO authenticated[\s\S]*?r\.active = true/));
check('draft insert gated by reviewer identity', () => assert.match(migration, /FOR INSERT TO authenticated[\s\S]*?reviewer_id = auth\.uid\(\)/));
check('draft insert denies reviewer self-edits', () => assert.match(migration, /p\.submitted_by <> auth\.uid\(\)/));
check('private drafts have RLS', () => assert.match(migration, /answer_review_edit_drafts ENABLE ROW LEVEL SECURITY/));
check('private drafts grant only SELECT and INSERT', () => assert.match(migration, /GRANT SELECT, INSERT ON TABLE public\.answer_review_edit_drafts TO authenticated/));
check('no reviewer draft UPDATE grant', () => assert.doesNotMatch(migration, /GRANT [^;]*(?:UPDATE|ALL) ON TABLE public\.answer_review_edit_drafts TO authenticated/));
check('no reviewer draft DELETE grant', () => assert.doesNotMatch(migration, /GRANT [^;]*(?:DELETE|ALL) ON TABLE public\.answer_review_edit_drafts TO authenticated/));
check('draft creation must have proposal foreign key', () => assert.match(migration, /proposal_id uuid NOT NULL REFERENCES public\.answer_review_proposals \(id\) ON DELETE CASCADE/));
check('reviewer identities are redacted after account deletion', () => assert.match(migration, /reviewer_id uuid REFERENCES auth\.users \(id\) ON DELETE SET NULL/));
check('proposal timestamps overwritten by server clock', () => assert.match(migration, /NEW\.created_at := clock_timestamp\(\);[\s\S]*?pg_advisory_xact_lock/));
check('proposal hourly cap enforced', () => assert.match(migration, /IF recent_count >= 8 THEN/));
check('review decisions have server timestamp trigger', () => assert.match(migration, /CREATE TRIGGER answer_review_actions_stamp_server_time/));
check('review draft server timestamp trigger', () => assert.match(migration, /CREATE TRIGGER answer_review_edit_drafts_stamp_server_time/));
check('timestamp stamping function not executable by untrusted roles', () => assert.match(migration, /REVOKE ALL ON FUNCTION public\.stamp_answer_review_event\(\) FROM PUBLIC, anon, authenticated/));
check('draft event trigger function has fixed search path', () => assert.match(migration, /SECURITY DEFINER\s+SET search_path = pg_catalog, public/));
check('backdating bypass is covered in PostgreSQL integration SQL', () => assert.match(smoke, /backdated review proposal bypassed the hourly limit/));
check('backdated review action is covered', () => assert.match(smoke, /review decision accepted a forged client timestamp/));
check('backdated editorial draft is covered', () => assert.match(smoke, /editorial draft accepted forged client timestamp/));
check('reviewer self-edit is covered', () => assert.match(smoke, /reviewer was able to draft an edit for their own proposal/));
check('submitter cannot read private editorial drafts', () => assert.match(smoke, /unprivileged submitter could read unpublished reviewer edits/));
check('reviewer deletion retains redacted draft history', () => assert.match(smoke, /reviewer account deletion erased an immutable editorial draft/));
check('API validates edited content before submission', () => assert.match(api, /const validated = validateReviewEditDraft\(wording, rationale\)/));
check('API uses the logged-in account ID for reviewer identity', () => assert.match(api, /reviewer_id: session\.user\.id/));
check('API fails closed if editorial draft service does not confirm ID', () => assert.match(api, /Could not confirm the saved editorial draft/));
check('API reads edit drafts alongside reviewer queue', () => assert.match(api, /answer_review_edit_drafts\(id,proposal_id,reviewer_id,proposed_text,rationale,created_at\)/));
check('API validates nested editorial data before rendering', () => assert.match(api, /isSafeEditorialEdit\(value, String\(item\.id\)\)/));
check('UI only enables editor in reviewer branch', () => assert.ok(ui.indexOf('if (!isReviewer)') < ui.indexOf('Suggest corrected wording')));
check('UI does not offer author a draft-edit button for own report', () => assert.match(ui, /proposal\.submitted_by === session\.user\.id/));
check('UI asks for explicit confirmation before submitting', () => assert.match(ui, /window\.confirm\("Submit this private editorial suggestion/));
check('UI states drafts are unpublished', () => assert.match(ui, /never become answers, public content/));
check('UI uses explicit textarea length bounds', () => assert.match(ui, /minLength=\{20\} maxLength=\{5000\}/));
check('UI shows historical edits rather than overwriting', () => assert.match(ui, /Previous private editorial drafts/));
check('UI warns about not replacing the AI answer', () => assert.match(ui, /Nothing was published or changed in the chatbot/));
check('per-proposal editorial history has 50-record DB cap', () => assert.match(migration, /answer_review_edit_drafts WHERE proposal_id = NEW.proposal_id\) >= 50/));
check('editorial flood guard uses per-proposal advisory lock', () => assert.match(migration, /pg_advisory_xact_lock\(hashtextextended\(NEW.proposal_id::text, 846292\)\)/));
check('draft insertion guard trigger is registered', () => assert.match(migration, /CREATE TRIGGER answer_review_edit_drafts_limit_submissions/));
check('draft insertion guard cannot be invoked by untrusted roles', () => assert.match(migration, /REVOKE ALL ON FUNCTION public.enforce_answer_review_edit_draft_limit\(\) FROM PUBLIC, anon, authenticated/));
check('review action history also has 50-record DB cap', () => assert.match(migration, /answer_review_actions WHERE proposal_id = NEW.proposal_id\) >= 50/));
check('decision flood guard uses a separate advisory lock namespace', () => assert.match(migration, /pg_advisory_xact_lock\(hashtextextended\(NEW.proposal_id::text, 846293\)\)/));
check('decision flood guard cannot be invoked by untrusted roles', () => assert.match(migration, /REVOKE ALL ON FUNCTION public.enforce_answer_review_decision_limit\(\) FROM PUBLIC, anon, authenticated/));
check('decision flood guard installed on table', () => assert.match(migration, /CREATE TRIGGER answer_review_actions_limit_submissions/));
console.log(`Editorial security and draft workflow: ${n}/${n} passed.`);
