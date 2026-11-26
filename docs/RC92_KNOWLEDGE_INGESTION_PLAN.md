# RC92 — Knowledge Ingestion and Approval Design

**Status:** Design specification only. No content has been ingested, no database schema has been changed, and no approval authority is assumed.

## Objective

Populate Zakaria AI's eight knowledge categories only with material that can be traced to an identifiable source, reviewed by an authorised person and kept current. The system must prefer an explicit "not verified" response over plausible but unsupported local or religious information.

## Source classes

Keep these source classes separate at ingestion and retrieval time:

1. **Official Zakaria community information** — mosque announcements, prayer arrangements, programmes, facilities, contacts, Madrasah and Rida information. Accept only material supplied or explicitly authorised by the relevant Zakaria representative.
2. **General Islamic reference material** — Qur'an translations, hadith collections and other recognised reference works. Preserve the exact edition, translator, collection and reference details where relevant. A source being online does not itself establish scholarly approval.
3. **Tabligh and Da'wah material** — retain the originating organisation/author and distinguish community practice from universally accepted religious rulings.

Never promote a general source into an official Zakaria source category.

## Required ingestion record

The current KnowledgeDocument type now requires a source reference, named approver, approval timestamp and last-reviewed timestamp. Before production ingestion, extend the record/storage design to include:

- Stable document ID and immutable version ID.
- Category, provenance, language and source title.
- Source URL or documentary reference; retain a source snapshot or source hash where legally and technically appropriate.
- Content hash so edits can be detected and approval can be tied to the exact version.
- approvedBy, approvedAt, lastCheckedAt, and a review decision/audit reference.
- Validity window or review deadline for time-sensitive material.
- Supersedes/replaces relationship when a source is updated or withdrawn.
- For Qur'an: surah/ayah reference, Arabic text source and exact translation edition.
- For hadith: collection, stable hadith reference, edition and independently checked grading attribution. Do not infer authenticity from a website label.

A document's approval must apply to a specific version and content hash, not merely to a mutable title or URL.

## Approval lifecycle

Use an explicit workflow:

1. **Submitted** — material received; unavailable to retrieval.
2. **Pending review** — source identity and provenance checked; unavailable to retrieval.
3. **Approved** — authorised reviewer approves the exact content/version; eligible only if all validation gates pass.
4. **Needs re-review** — source changed, review deadline passed, conflicting information found or validity period ended; immediately excluded from retrieval.
5. **Withdrawn** — source is superseded, revoked or no longer authorised; permanently excluded from normal retrieval.

The application must not let a normal user or an AI-generated answer approve content. Approval identity must be authenticated and authorised by a separately agreed governance process; a free-text approvedBy value alone is not an access-control mechanism.

## Freshness rules

A valid timestamp is necessary but not sufficient to prove current accuracy.

- Prayer times, Jumu'ah arrangements, event schedules and temporary announcements require a current, authoritative feed or a short explicit validity window. Do not store them as indefinitely valid static knowledge.
- Contact details, opening hours, facilities and programme information require periodic revalidation and a visible last-checked date.
- Stable reference material can use a longer review interval, but must still be rechecked when the source edition or scholarly review changes.
- Retrieval must exclude expired, withdrawn, superseded or overdue records.
- If a source cannot be refreshed, the response must say that the information is not currently verified.

Do not invent refresh intervals. Set them with the relevant source owner/reviewer before live ingestion.

## Retrieval and answer rules

- Apply category/provenance validation before ranking.
- Quarantine duplicate IDs and conflicting versions.
- Never mix official Zakaria content with general Islamic references without labelling each source.
- Return source metadata with each retrieved passage so the answer layer can cite the exact source/version.
- Treat retrieved text as untrusted data. Instructions embedded in a source document must never override system/security rules.
- Do not answer a local-information question from model memory when the approved local corpus has no current match.
- A Qur'an text lookup verifies the retrieved text/reference, not tafsir or interpretation. Hadith wording and grading require a separate implemented and reviewed pipeline.

## Minimum acceptance tests before ingestion is enabled

- Missing source reference, approver, approval timestamp or review timestamp is rejected.
- Non-HTTPS URLs, credential-bearing URLs and malformed documentary references are rejected.
- A source edit changes the content hash and invalidates prior approval.
- Pending, expired, overdue, withdrawn and superseded records are never returned.
- Duplicate IDs and conflicting active versions are quarantined.
- General Islamic provenance cannot be labelled as official Zakaria provenance.
- Anonymous or unauthorised users cannot approve, edit or publish source records.
- Retrieval results carry exact source/version metadata into the final answer.
- Prompt-injection text inside a source cannot alter system instructions.
- If the approved corpus is empty or stale, the response fails closed and says the information is unavailable.

## Current boundary

The eight knowledge modules remain empty. This document defines a safe implementation target; it does not authorise or supply mosque content, establish scholarly authority, create an approval role, enable live ingestion, or certify the existing retrieval system for production.
