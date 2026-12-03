/**
 * Server-side editorial approval gate for future Islamic lesson records.
 *
 * This validates explicit review evidence; it does not authenticate a
 * reviewer's credentials. No current server knowledge record is promoted by
 * this module. The current edge knowledge set remains official community and
 * Tabligh source material only.
 */
export type EditorialReviewDecision = "approve" | "request-changes" | "reject";
export type EditorialRepresentation = "direct-quotation" | "translation" | "paraphrase" | "summary";

export interface ServerEditorialReview {
  lessonId: string;
  createdBy: string;
  reviewedContent: string;
  version: number;
  status: string;
  source: {
    title: string;
    authorOrEditor: string;
    publisher: string;
    edition: string;
    publicationYear: number;
    locator: string;
    identifier: string;
    reference: string;
    originalLanguage: string;
    representation: EditorialRepresentation;
    translator?: string;
  };
  reviewer?: {
    reviewerId: string;
    displayName: string;
    qualification: string;
    institutionOrAuthority: string;
    reviewedAt: string;
    decision: EditorialReviewDecision;
    rationale: string;
    evidenceReference: string;
  };
  history: Array<{
    version: number;
    from: string | null;
    to: string;
    actorId: string;
    occurredAt: string;
    note: string;
  }>;
}

const REQUIRED_CATEGORIES = new Set(["islamic", "quran", "hadith", "worship"]);

function nonBlank(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value;
}

function hasChronologicalHistory(history: ServerEditorialReview["history"]): boolean {
  if (!Array.isArray(history)) return false;
  let previous = Number.NEGATIVE_INFINITY;
  for (const event of history) {
    if (!event || !validTimestamp(event.occurredAt)) return false;
    const current = Date.parse(event.occurredAt);
    if (current < previous) return false;
    previous = current;
  }
  return true;
}

export function requiresServerEditorialApproval(category: string): boolean {
  return REQUIRED_CATEGORIES.has(category);
}

export function hasQualifiedEditorialApproval(
  record: ServerEditorialReview | undefined,
  expected?: { lessonId?: string; sourceTitle?: string; sourceReference?: string; content?: string },
): boolean {
  if (!record || !nonBlank(record.lessonId) || !nonBlank(record.createdBy) ||
      !Number.isInteger(record.version) || record.version < 1 || record.status !== "approved") return false;
  const source = record.source;
  if (!source || !nonBlank(record.reviewedContent)) return false;
  if (expected?.content !== undefined && record.reviewedContent !== expected.content) return false;
  if (expected?.lessonId && record.lessonId !== expected.lessonId) return false;
  if (expected?.sourceTitle && source.title !== expected.sourceTitle) return false;
  if (expected?.sourceReference && source.reference !== expected.sourceReference) return false;

  if (!nonBlank(source.title) || !nonBlank(source.authorOrEditor) ||
      !nonBlank(source.publisher) || !nonBlank(source.edition) || !nonBlank(source.locator) ||
      !nonBlank(source.identifier) || !nonBlank(source.reference) || !nonBlank(source.originalLanguage) ||
      !Number.isInteger(source.publicationYear) || source.publicationYear < 1 ||
      source.publicationYear > 9999 ||
      !["direct-quotation", "translation", "paraphrase", "summary"].includes(source.representation)) {
    return false;
  }
  if (source.representation === "translation" && !nonBlank(source.translator)) return false;

  const reviewer = record.reviewer;
  if (!reviewer || !nonBlank(reviewer.reviewerId) || !nonBlank(reviewer.displayName) ||
      !nonBlank(reviewer.qualification) || !nonBlank(reviewer.institutionOrAuthority) ||
      !nonBlank(reviewer.rationale) || !nonBlank(reviewer.evidenceReference) ||
      reviewer.decision !== "approve" || reviewer.reviewerId === record.createdBy ||
      !validTimestamp(reviewer.reviewedAt)) return false;

  if (!Array.isArray(record.history) || record.history.length === 0 ||
      !hasChronologicalHistory(record.history)) return false;
  const finalEvent = record.history[record.history.length - 1];
  if (!finalEvent || typeof finalEvent !== "object") return false;
  return finalEvent.version === record.version &&
    finalEvent.from === "pending-review" &&
    finalEvent.to === "approved" &&
    finalEvent.actorId === reviewer.reviewerId &&
    finalEvent.occurredAt === reviewer.reviewedAt &&
    nonBlank(finalEvent.note) &&
    validTimestamp(finalEvent.occurredAt);
}

/** Candidate-level gate: non-lesson records keep their existing source policy. */
export function hasRequiredEditorialApproval(
  category: string,
  record: ServerEditorialReview | undefined,
  expected?: { lessonId?: string; sourceTitle?: string; sourceReference?: string; content?: string },
): boolean {
  return !requiresServerEditorialApproval(category) || hasQualifiedEditorialApproval(record, expected);
}
