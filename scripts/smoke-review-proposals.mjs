import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateReviewProposalDraft } from '../src/features/review-proposals-api.ts';

const migration = await readFile(new URL('../supabase/migrations/20261026110000_add_answer_review_workflow.sql', import.meta.url), 'utf8');
const postgresSmoke = await readFile(new URL('./postgres-migration-smoke.sql', import.meta.url), 'utf8');
const api = await readFile(new URL('../src/features/review-proposals-api.ts', import.meta.url), 'utf8');
const chat = await readFile(new URL('../src/components/ChatSection.tsx', import.meta.url), 'utf8');
const queue = await readFile(new URL('../src/components/ReviewerQueue.tsx', import.meta.url), 'utf8');
const account = await readFile(new URL('../src/components/AccountPanel.tsx', import.meta.url), 'utf8');
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }
function rejects(fn, pattern) { assert.throws(fn, pattern); }

const validQuran = {
  reference: 'Al-Baqarah 2:255',
  translation: 'English translation excerpt',
  sourceUrl: 'https://api.alquran.cloud/v1/ayah/2:255/en.sahih',
  sourceKind: 'quran-translation',
  language: 'English',
  retrievalProvider: 'alquran.cloud',
  verificationScope: 'retrieval-only',
};
const validHadith = {
  reference: 'Sahih al-Bukhari 1',
  sourceUrl: 'https://sunnah.com/bukhari:1',
  sourceKind: 'hadith',
  retrievalProvider: 'sunnah.com',
  verificationScope: 'retrieval-only',
};

check('valid report without a source is accepted', () => {
  assert.deepEqual(validateReviewProposalDraft({ category: 'accuracy', answerExcerpt: 'Sample answer' }), {
    category: 'accuracy', answer_excerpt: 'Sample answer', source_kind: null, source_reference: null,
    source_url: null, reviewer_note: null, suggested_correction: null,
  });
});
check('answer excerpt whitespace is trimmed', () => assert.equal(validateReviewProposalDraft({ category: 'other', answerExcerpt: '  answer  ' }).answer_excerpt, 'answer'));
check('reviewer note whitespace is trimmed', () => assert.equal(validateReviewProposalDraft({ category: 'other', answerExcerpt: 'answer', reviewerNote: '  note  ' }).reviewer_note, 'note'));
check('suggested correction whitespace is trimmed', () => assert.equal(validateReviewProposalDraft({ category: 'other', answerExcerpt: 'answer', suggestedCorrection: '  correction  ' }).suggested_correction, 'correction'));
check('valid report category is preserved', () => assert.equal(validateReviewProposalDraft({ category: 'citation', answerExcerpt: 'answer' }).category, 'citation'));
check('unknown report category is rejected', () => rejects(() => validateReviewProposalDraft({ category: 'admin' , answerExcerpt: 'answer' }), /valid review category/i));
check('empty answer excerpt is rejected', () => rejects(() => validateReviewProposalDraft({ category: 'accuracy', answerExcerpt: '   ' }), /between 1 and 3,000/i));
check('overlong answer excerpt is rejected', () => rejects(() => validateReviewProposalDraft({ category: 'accuracy', answerExcerpt: 'x'.repeat(3001) }), /between 1 and 3,000/i));
check('non-text answer excerpt is rejected', () => rejects(() => validateReviewProposalDraft({ category: 'accuracy', answerExcerpt: 23 }), /required/i));
check('overlong reviewer note is rejected', () => rejects(() => validateReviewProposalDraft({ category: 'accuracy', answerExcerpt: 'answer', reviewerNote: 'x'.repeat(1001) }), /1,000 characters/i));
check('overlong correction is rejected', () => rejects(() => validateReviewProposalDraft({ category: 'accuracy', answerExcerpt: 'answer', suggestedCorrection: 'x'.repeat(2001) }), /2,000 characters/i));
check('canonical Qur’an translation source is accepted', () => assert.equal(validateReviewProposalDraft({ category: 'citation', answerExcerpt: 'answer', source: validQuran }).source_url, validQuran.sourceUrl));
check('canonical hadith source is accepted', () => assert.equal(validateReviewProposalDraft({ category: 'citation', answerExcerpt: 'answer', source: validHadith }).source_kind, 'hadith'));
check('Qur’an reference must identify the same verse as its source URL', () => rejects(() => validateReviewProposalDraft({ category: 'citation', answerExcerpt: 'answer', source: { ...validQuran, reference: 'Al-Baqarah 2:256' } }), /canonical source/i));
check('hadith reference must identify the same collection and number as its source URL', () => rejects(() => validateReviewProposalDraft({ category: 'citation', answerExcerpt: 'answer', source: { ...validHadith, reference: 'Sahih Muslim 1' } }), /canonical source/i));
check('forged lookalike Quran hostname is rejected', () => rejects(() => validateReviewProposalDraft({ category: 'citation', answerExcerpt: 'answer', source: { ...validQuran, sourceUrl: 'https://api.alquran.cloud.attacker.invalid/v1/ayah/2:255/en.sahih' } }), /canonical source/i));
check('source URL with query parameters is rejected', () => rejects(() => validateReviewProposalDraft({ category: 'citation', answerExcerpt: 'answer', source: { ...validQuran, sourceUrl: `${validQuran.sourceUrl}?redirect=https://evil.example` } }), /canonical source/i));
check('Qur’an source without required provenance is rejected', () => rejects(() => validateReviewProposalDraft({ category: 'citation', answerExcerpt: 'answer', source: { reference: '2:255', sourceUrl: validQuran.sourceUrl, sourceKind: 'quran-translation' } }), /canonical source/i));
check('unsupported source domain is rejected', () => rejects(() => validateReviewProposalDraft({ category: 'citation', answerExcerpt: 'answer', source: { ...validHadith, sourceUrl: 'https://example.org/hadith' } }), /canonical source/i));
check('source reference is normalized through the shared validator', () => assert.equal(validateReviewProposalDraft({ category: 'citation', answerExcerpt: 'answer', source: { ...validQuran, reference: '  2:255  ' } }).source_reference, '2:255'));
check('API reuses the canonical chat source validator', () => assert.match(api, /parseChatSourceMeta\(input\.source\)/));
check('review service URL uses shared HTTPS and public-key validation', () => assert.match(api, /validateSupabaseBrowserConfig\(/));
check('expired sessions are rejected before a request', () => assert.match(api, /session\.expires_at <= Math\.floor\(Date\.now\(\) \/ 1000\)/));
check('authenticated request uses the access-token bearer header', () => assert.match(api, /Authorization: `Bearer \$\{session\.access_token\}`/));
check('requests have a bounded timeout', () => assert.match(api, /setTimeout\(\(\) => controller\.abort\(\), 8000\)/));
check('review requests bypass browser cache', () => assert.match(api, /cache: "no-store"/));
check('review requests reject redirects', () => assert.match(api, /redirect: "error"/));
check('review requests never send browser cookies', () => assert.match(api, /credentials: "omit"/));
check('submission is explicitly inserted under the signed-in user id', () => assert.match(api, /submitted_by: session\.user\.id/));
check('submission requires a single valid returned UUID before confirmation', () => assert.match(api, /rows\.length !== 1.*UUID\.test/s));
check('review queue asks for no more than 50 proposals', () => assert.match(api, /order=created_at\.desc,id\.desc&limit=50/));
check('review history paging has bounded non-negative offset', () => assert.match(api, /Number\.isSafeInteger\(offset\).*offset < 0.*offset > 100000/));
check('review history loads older pages through explicit button', () => { assert.match(queue, /Load older reports/); assert.match(queue, /listReviewProposals\(session, proposals\.length\)/); });
check('review decisions accept only the three defined disposition values', () => assert.match(api, /approved_for_editorial_follow_up.*rejected.*changes_requested/s));
check('review decision cannot be recorded against a malformed proposal id', () => assert.match(api, /if \(!UUID\.test\(proposalId\)\)/));
check('reviewer controls stay hidden until membership is checked and only reviewers get queue controls', () => { assert.match(queue, /if \(!checkedMembership \|\| checkedUserId !== session\.user\.id\) return null/); assert.match(queue, /if \(!isReviewer\)/); assert.match(queue, /Answer review queue/); });
check('pending review count is explicitly scoped to loaded reports', () => { assert.match(queue, /pending in loaded reports/); assert.match(queue, /pending proposals among \$\{proposals\.length\} loaded reports/); });
check('review history count discloses pagination limitations', () => assert.match(queue, /The pending count includes loaded reports only/));
check('reviewers can filter loaded reports by decision state', () => { assert.match(queue, /reviewFilter === \"pending\"/); assert.match(queue, /Pending or changes requested/); assert.match(queue, /Approved or rejected/); assert.match(queue, /visibleProposals\.map/); });
check('reviewer action label says editorial follow-up, not publication', () => assert.match(queue, /Approved for editorial follow-up/));
check('decision feedback states production answers are not changed or published', () => assert.match(queue, /does not publish or change any answer/));
check('user must explicitly click submit to persist a proposal', () => assert.match(chat, /onClick=\{\(\) => void handleSubmitReviewProposal\(\)\}/));
check('submission button is disabled while signed out or busy', () => assert.match(chat, /disabled=\{!isSignedIn \|\| submissionBusy\}/));
check('report UI explains private queue storage before submission', () => assert.match(chat, /stored in the configured private review queue and shared with authorised reviewers/));
check('review queue component is only mounted within signed-in account UI', () => assert.match(account, /session \? <div className="account-form">[\s\S]*?<ReviewerQueue key=\{session.user.id\} session=\{session\}/));
check('reviewers table and proposals table both enable RLS', () => {
  assert.match(migration, /ALTER TABLE public\.answer_reviewers ENABLE ROW LEVEL SECURITY/);
  assert.match(migration, /ALTER TABLE public\.answer_review_proposals ENABLE ROW LEVEL SECURITY/);
});
check('review action table enables RLS', () => assert.match(migration, /ALTER TABLE public\.answer_review_actions ENABLE ROW LEVEL SECURITY/));
check('submitter insert policy binds submitted_by to auth.uid', () => assert.match(migration, /WITH CHECK \(submitted_by = auth\.uid\(\)\)/));
check('review actions require active reviewer membership and self identity', () => {
  assert.match(migration, /reviewer_id = auth\.uid\(\)/);
  assert.match(migration, /r\.user_id = auth\.uid\(\) AND r\.active = true/);
});
check('clients cannot update or delete submitted proposals or review decisions', () => {
  assert.match(migration, /REVOKE ALL ON TABLE public\.answer_review_proposals FROM PUBLIC, anon, authenticated/);
  assert.match(migration, /REVOKE ALL ON TABLE public\.answer_review_actions FROM PUBLIC, anon, authenticated/);
  assert.match(migration, /GRANT SELECT, INSERT ON TABLE public\.answer_review_proposals TO authenticated/);
  assert.match(migration, /GRANT SELECT, INSERT ON TABLE public\.answer_review_actions TO authenticated/);
  assert.doesNotMatch(migration, /GRANT (?:UPDATE|DELETE|ALL) ON TABLE public\.answer_review_proposals TO authenticated/);
});
check('reviewer membership cannot be changed by authenticated clients', () => {
  assert.match(migration, /REVOKE ALL ON TABLE public\.answer_reviewers FROM PUBLIC, anon, authenticated/);
  assert.match(migration, /GRANT SELECT ON TABLE public\.answer_reviewers TO authenticated/);
  assert.doesNotMatch(migration, /GRANT (?:INSERT|UPDATE|DELETE|ALL) ON TABLE public\.answer_reviewers TO authenticated/);
});
check('proposal history cascades on submitter account deletion', () => assert.match(migration, /submitted_by uuid NOT NULL REFERENCES auth\.users \(id\) ON DELETE CASCADE/));
check('review decisions survive reviewer-account deletion with identity redacted', () => { assert.match(migration, /reviewer_id uuid REFERENCES auth\.users \(id\) ON DELETE SET NULL/); assert.match(api, /action\.reviewer_id === null \|\| UUID\.test/); assert.match(api, /reviewer_id: typeof action\.reviewer_id === \"string\" \? action\.reviewer_id : null/); assert.match(postgresSmoke, /review audit decision should survive reviewer deletion with a null reviewer id/); });
check('database rate limiter caps submissions at eight per hour', () => {
  assert.match(migration, /recent_count >= 8/);
  assert.match(migration, /interval '1 hour'/);
  assert.match(migration, /pg_advisory_xact_lock/);
});
check('active reviewers are forbidden from deciding their own proposal', () => assert.match(migration, /AND NOT EXISTS \([\s\S]*?p\.submitted_by = auth\.uid\(\)/));
check('reviewer data cannot render under a switched account before membership is rechecked', () => { assert.match(queue, /setCheckedUserId\(null\)/); assert.match(queue, /checkedUserId !== session\.user\.id/); });
check('ordinary users can refresh a private submission history', () => {
  assert.match(queue, /My answer feedback/);
  assert.match(queue, /Refresh my reports/);
  assert.match(queue, /void refresh\(\);/);
});
check('ordinary-user history filters visible entries to the signed-in submitter', () => assert.match(queue, /proposals\.filter\(\(proposal\) => proposal\.submitted_by === session\.user\.id\)/));
check('submission-history UI labels decisions as non-publishing editorial follow-up', () => {
  assert.match(queue, /do not publish or change assistant answers/);
  assert.match(queue, /Nothing is published automatically/);
});
check('source constraints explicitly require matching kind, reference and URL', () => {
  assert.match(migration, /source_url IS NOT NULL/);
  assert.match(migration, /source_url ~ '\^https:\/\/api/);
  assert.match(migration, /source_url ~ '\^https:\/\/sunnah/);
});

console.log(`Answer review workflow smoke test passed: ${passed}/${passed} assertions.`);
console.log('Scope: runtime validation of draft inputs plus source-level UI/RLS contract checks. This does not replace applying the migration and testing it against a disposable Supabase/PostgreSQL instance.');
