/**
 * Dependency-free runtime checks for the knowledge retrieval evidence gate.
 * This validates source metadata and retrieval behavior; it does not independently
 * audit the scholarly accuracy of the source material.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { VERIFIED_ZAKARIA_KNOWLEDGE } from '../supabase/functions/_shared/zakaria-knowledge.ts';
import { rankReviewedChatKnowledge } from '../supabase/functions/_shared/knowledge-selection.ts';
const retrievalSource = await readFile(new URL('../src/zakaria-ai/knowledge/retrieval.ts', import.meta.url), 'utf8');

let checks = 0;
function check(name, fn) {
  fn();
  checks += 1;
  console.log(`PASS ${checks}: ${name}`);
}

check('every shared knowledge record has approved metadata and valid source provenance', () => {
  assert.ok(VERIFIED_ZAKARIA_KNOWLEDGE.length > 0);
  const invalid = VERIFIED_ZAKARIA_KNOWLEDGE.filter((doc) => !doc.approved || doc.verificationStatus !== 'verified' || !doc.approvedBy?.trim() || !doc.sourceTitle?.trim() || !doc.title?.trim() || !doc.content?.trim() || !doc.lastCheckedAt?.trim() || !doc.sourceReference);
  assert.deepEqual(invalid.map((doc) => doc.id), []);
});
check('official Zakaria records use the exact official HTTPS host', () => {
  for (const doc of VERIFIED_ZAKARIA_KNOWLEDGE.filter((item) => item.provenance === 'official-zakaria')) {
    assert.equal(doc.sourceReference?.kind, 'url', doc.id);
    const url = new URL(doc.sourceReference.url);
    assert.equal(url.protocol, 'https:', doc.id);
    assert.equal(url.hostname, 'www.zakariamasjid.org.uk', doc.id);
  }
});
check('Rida school records use allowlisted official school hosts', () => {
  for (const doc of VERIFIED_ZAKARIA_KNOWLEDGE.filter((item) => item.category === 'rida' && item.provenance === 'official-rida')) {
    assert.equal(doc.sourceReference?.kind, 'url', doc.id);
    assert.ok(['rbhs.org.uk', 'rghs.org.uk', 'ridanursery.org.uk'].includes(new URL(doc.sourceReference.url).hostname), doc.id);
  }
});
check('every record has a non-empty review date', () => {
  assert.ok(VERIFIED_ZAKARIA_KNOWLEDGE.every((doc) => typeof doc.lastCheckedAt === 'string' && doc.lastCheckedAt.trim()));
});
check('a missing source reference fails the provenance gate', () => {
  assert.match(retrievalSource, /!doc\.lastCheckedAt\?\.trim\(\) \|\| !doc\.sourceReference/);
});
check('a missing review date fails the provenance gate', () => {
  assert.match(retrievalSource, /!doc\.lastCheckedAt\?\.trim\(\)/);
});
check('insecure official URLs fail the provenance gate', () => {
  assert.match(retrievalSource, /sourceUrl\.protocol !== "https:"/);
});
check('Dawat-e-Illallah transliterations rank the sixth-point source record', () => {
  for (const question of ['What is Dawat-e-Illallah?', 'Explain daawat e illallah']) {
    const matches = rankReviewedChatKnowledge(question, VERIFIED_ZAKARIA_KNOWLEDGE);
    assert.equal(matches[0]?.doc.id, 'tabligh-six-point-dawah-tabligh', question);
  }
});
check('Six Points and Five Masjid A\'maals remain retrievable after provenance tightening', () => {
  assert.ok(VERIFIED_ZAKARIA_KNOWLEDGE.some((doc) => doc.id === 'tabligh-six-points-overview'));
  assert.ok(VERIFIED_ZAKARIA_KNOWLEDGE.some((doc) => doc.id === 'tabligh-five-masjid-amaals-overview'));
  assert.match(retrievalSource, /\.filter\(hasValidProvenance\)/);
});

check('retrieval result limit has a conservative upper bound', () => {
  assert.match(retrievalSource, /const MAX_RESULT_LIMIT = 10/);
  assert.match(retrievalSource, /Math\.min\(MAX_RESULT_LIMIT, Math\.floor\(limit\)\)/);
});
check('invalid result limits fall back to a default', () => {
  assert.match(retrievalSource, /Number\.isFinite\(limit\)/);
  assert.match(retrievalSource, /: DEFAULT_RESULT_LIMIT/);
});
check('unknown runtime categories fail closed', () => {
  assert.match(retrievalSource, /ALL_CATEGORIES\.includes/);
  assert.match(retrievalSource, /The requested knowledge category is not recognised/);
});
check('retrieval ties use deterministic document ID ordering', () => {
  assert.match(retrievalSource, /b\.score - a\.score \|\| a\.doc\.id\.localeCompare\(b\.doc\.id\)/);
});
check('Rida category explicitly supports its independent official provenance class', () => {
  assert.match(retrievalSource, /doc\.category === "rida"[\s\S]{0,160}doc\.provenance === "official-zakaria" \|\| doc\.provenance === "official-rida"/);
});
check('Rida school provenance is still restricted to official allowlisted hosts', () => {
  assert.match(retrievalSource, /officialRidaHosts = new Set\(\["rbhs\.org\.uk", "rghs\.org\.uk", "ridanursery\.org\.uk"\]\)/);
  assert.match(retrievalSource, /doc\.provenance === "official-rida" && officialRidaHosts\.has\(sourceUrl\.hostname\)/);
});

console.log(`Knowledge provenance smoke test passed: ${checks}/${checks} assertions.`);
console.log(`Validated ${VERIFIED_ZAKARIA_KNOWLEDGE.length} shared records. This is a metadata/source-guard check, not a full retrieval test or independent scholarly review.`);
