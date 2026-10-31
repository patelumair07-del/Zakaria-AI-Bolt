/** Direct, dependency-free parser checks for persisted review records. */
import assert from 'node:assert/strict';
import { parseReviewProposal } from '../src/features/review-proposals-api.ts';
const id1 = '11111111-1111-4111-8111-111111111111';
const id2 = '22222222-2222-4222-8222-222222222222';
const id3 = '33333333-3333-4333-8333-333333333333';
const date = '2026-10-27T18:00:00Z';
const base = {
  id: id1, submitted_by: id2, category: 'citation', source_kind: null,
  source_reference: null, source_url: null,
  answer_excerpt: 'The example excerpt for review.', reviewer_note: null,
  suggested_correction: null, created_at: date,
  answer_review_actions: [], answer_review_edit_drafts: [],
};
const copy = (props = {}) => ({ ...base, ...props });
const qurl = 'https://api.alquran.cloud/v1/ayah/2:255/en.sahih';
let checks = 0;
function yes(message, run) { run(); checks++; console.log(`PASS ${message}`); }
function rejected(message, record) {
  yes(message, () => assert.throws(() => parseReviewProposal(record), /invalid/));
}
yes('accepts valid unsourced proposal', () => assert.equal(parseReviewProposal(base).id, id1));
yes('accepts valid sourced Qur’an proposal', () => assert.equal(parseReviewProposal(copy({source_kind:'quran-translation',source_reference:'Surah 2:255',source_url:qurl})).source_url, qurl));
yes('accepts genuine hadith canonical citation', () => assert.equal(parseReviewProposal(copy({source_kind:'hadith',source_reference:'Sahih al-Bukhari 1',source_url:'https://sunnah.com/bukhari:1'})).source_kind, 'hadith'));
yes('accepts recorded decision', () => assert.equal(parseReviewProposal(copy({answer_review_actions:[{id:id3,reviewer_id:id2,decision:'changes_requested',reviewer_note:null,created_at:date}]})).answer_review_actions.length,1));
yes('accepts private editorial history', () => assert.equal(parseReviewProposal(copy({answer_review_edit_drafts:[{id:id3,proposal_id:id1,reviewer_id:id2,proposed_text:'a'.repeat(20),rationale:null,created_at:date}]})).answer_review_edit_drafts.length,1));
rejected('rejects partial citation with reference but no URL', copy({source_reference:'Surah 2:255'}));
rejected('rejects partial citation with type but no URL', copy({source_kind:'quran-translation',source_reference:'Surah 2:255'}));
rejected('rejects partial citation with URL but no reference', copy({source_kind:'quran-translation',source_url:qurl}));
rejected('rejects URL/reference without source type', copy({source_reference:'Surah 2:255',source_url:qurl}));
rejected('rejects source type alone', copy({source_kind:'hadith'}));
rejected('rejects spoofed label mismatched to URL', copy({source_kind:'quran-translation',source_reference:'Surah 3:255',source_url:qurl}));
rejected('rejects nonexistent Qur’an verse', copy({source_kind:'quran-translation',source_reference:'Surah 1:8',source_url:'https://api.alquran.cloud/v1/ayah/1:8/en.sahih'}));
rejected('rejects forged URL domain', copy({source_kind:'quran-translation',source_reference:'Surah 2:255',source_url:'https://api.alquran.cloud.evil.test/v1/ayah/2:255/en.sahih'}));
rejected('rejects script links', copy({source_kind:'hadith',source_reference:'Bukhari 1',source_url:'javascript:alert(1)'}));
rejected('rejects missing nested editorial history', copy({answer_review_edit_drafts:null}));
rejected('rejects cross-proposal editorial draft', copy({answer_review_edit_drafts:[{id:id3,proposal_id:id2,reviewer_id:id2,proposed_text:'a'.repeat(20),rationale:null,created_at:date}]}));
rejected('rejects malformed reviewer identity', copy({answer_review_edit_drafts:[{id:id3,proposal_id:id1,reviewer_id:'forged',proposed_text:'a'.repeat(20),rationale:null,created_at:date}]}));
rejected('rejects unauthorised-looking decision value', copy({answer_review_actions:[{id:id3,reviewer_id:id2,decision:'published',reviewer_note:null,created_at:date}]}));
rejected('rejects invalid proposal identifier', copy({id:'invalid'}));
rejected('rejects invalid category', copy({category:'unknown'}));
rejected('rejects overlong answer', copy({answer_excerpt:'x'.repeat(3001)}));
rejected('rejects malformed created date', copy({created_at:'tomorrow'}));
console.log(`${checks}/${checks} persisted review response boundary checks passed.`);
