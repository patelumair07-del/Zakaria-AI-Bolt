/**
 * Editorial governance for religious lesson content.
 *
 * This is a domain-level workflow, not an admin interface or a claim that any
 * existing content has been reviewed. Reviewer qualifications are recorded
 * as evidence supplied by an authorised human process; this module does not
 * authenticate credentials or decide who is qualified.
 */
export type EditorialStatus =
  | "draft"
  | "pending-review"
  | "changes-requested"
  | "approved"
  | "rejected"
  | "archived";

export type ContentRepresentation = "direct-quotation" | "translation" | "paraphrase" | "summary";

export interface LessonSourceMetadata {
  title: string;
  authorOrEditor: string;
  publisher: string;
  edition: string;
  publicationYear: number;
  locator: string;
  identifier: string;
  reference: string;
  originalLanguage: string;
  representation: ContentRepresentation;
  translator?: string;
}

export interface QualifiedReviewerEvidence {
  reviewerId: string;
  displayName: string;
  qualification: string;
  institutionOrAuthority: string;
  reviewedAt: string;
  decision: "approve" | "request-changes" | "reject";
  rationale: string;
  evidenceReference: string;
}

export interface EditorialEvent {
  version: number;
  from: EditorialStatus | null;
  to: EditorialStatus;
  actorId: string;
  occurredAt: string;
  note: string;
}

export interface LessonEditorialRecord {
  lessonId: string;
  createdBy: string;
  reviewedContent: string;
  version: number;
  status: EditorialStatus;
  source: LessonSourceMetadata;
  reviewer?: QualifiedReviewerEvidence;
  history: EditorialEvent[];
}

export interface EditorialValidation {
  eligible: boolean;
  errors: string[];
}

const REVIEWED_CONTENT = new Set(["islamic", "quran", "hadith", "worship"]);

export function requiresQualifiedEditorialReview(category: string): boolean {
  return REVIEWED_CONTENT.has(category);
}

function nonBlank(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value;
}

function hasChronologicalHistory(history: EditorialEvent[]): boolean {
  if (!Array.isArray(history) || history.length > 10000) return false;
  let previous = Number.NEGATIVE_INFINITY;
  for (const event of history) {
    // Persisted JSON is untrusted at runtime even though the domain type is strict.
    if (!event || typeof event !== "object" || !validTimestamp(event.occurredAt)) return false;
    const current = Date.parse(event.occurredAt);
    if (current < previous) return false;
    previous = current;
  }
  return true;
}

function followsHistory(history: EditorialEvent[], occurredAt: string): boolean {
  // Transition helpers also receive persisted records. Do not append to a
  // malformed, out-of-order, or unbounded history even when its final item
  // happens to look valid.
  if (!Array.isArray(history) || history.length >= 10000 || !hasChronologicalHistory(history)) return false;
  const previous = history[history.length - 1];
  return !previous || Date.parse(occurredAt) >= Date.parse(previous.occurredAt);
}

export function validateLessonEditorialRecord(
  record: LessonEditorialRecord | undefined,
  expected?: { lessonId?: string; sourceTitle?: string; sourceReference?: string; content?: string },
): EditorialValidation {
  const errors: string[] = [];
  if (!record) return { eligible: false, errors: ["Editorial record is missing."] };

  if (!nonBlank(record.lessonId)) errors.push("Lesson identifier is required.");
  if (!nonBlank(record.createdBy)) errors.push("Lesson author identifier is required.");
  if (!nonBlank(record.reviewedContent)) errors.push("The exact reviewed lesson content is required.");
  if (expected?.content !== undefined && record.reviewedContent !== expected.content) errors.push("Editorial approval belongs to different lesson content.");
  if (!Number.isInteger(record.version) || record.version < 1) errors.push("A positive integer version is required.");
  if (expected?.lessonId && record.lessonId !== expected.lessonId) errors.push("Editorial approval belongs to a different lesson.");
  if (expected?.sourceTitle && record.source?.title !== expected.sourceTitle) errors.push("Editorial approval references a different source title.");
  if (expected?.sourceReference && record.source?.reference !== expected.sourceReference) errors.push("Editorial approval references a different source location.");

  const source = record.source;
  if (!source) {
    errors.push("Source metadata is missing.");
  } else {
    for (const [field, value] of [
      ["source title", source.title],
      ["author or editor", source.authorOrEditor],
      ["publisher", source.publisher],
      ["edition", source.edition],
      ["source locator", source.locator],
      ["source identifier", source.identifier],
      ["source reference", source.reference],
      ["original language", source.originalLanguage],
    ] as const) {
      if (!nonBlank(value)) errors.push(`A non-empty ${field} is required.`);
    }
    if (!Number.isInteger(source.publicationYear) || source.publicationYear < 1 || source.publicationYear > 9999) {
      errors.push("A valid source publication year is required.");
    }
    if (!["direct-quotation", "translation", "paraphrase", "summary"].includes(source.representation)) {
      errors.push("The content representation must be classified.");
    }
    if (source.representation === "translation" && !nonBlank(source.translator)) {
      errors.push("Translator identity is required for translated content.");
    }
  }

  if (record.status !== "approved") errors.push("Lesson is not in the approved state.");
  const reviewer = record.reviewer;
  if (!reviewer) {
    errors.push("Qualified reviewer evidence is missing.");
  } else {
    for (const [field, value] of [
      ["reviewer identifier", reviewer.reviewerId],
      ["reviewer name", reviewer.displayName],
      ["reviewer qualification", reviewer.qualification],
      ["reviewing institution or authority", reviewer.institutionOrAuthority],
      ["review rationale", reviewer.rationale],
      ["review evidence reference", reviewer.evidenceReference],
    ] as const) {
      if (!nonBlank(value)) errors.push(`A non-empty ${field} is required.`);
    }
    if (!validTimestamp(reviewer.reviewedAt)) errors.push("A valid ISO reviewer decision date is required.");
    if (reviewer.decision !== "approve") errors.push("Reviewer decision must explicitly be approve.");
    if (reviewer.reviewerId === record.createdBy) errors.push("The lesson author cannot approve their own lesson.");
  }

  if (!Array.isArray(record.history) || record.history.length === 0) {
    errors.push("An immutable editorial history entry is required.");
  } else {
    if (!hasChronologicalHistory(record.history)) errors.push("Editorial history timestamps must be canonical and chronological.");
    const finalEvent: unknown = record.history[record.history.length - 1];
    const validFinalEvent = !!finalEvent && typeof finalEvent === "object" &&
      (finalEvent as EditorialEvent).to === "approved" &&
      (finalEvent as EditorialEvent).from === "pending-review" &&
      (finalEvent as EditorialEvent).version === record.version &&
      nonBlank((finalEvent as EditorialEvent).actorId) &&
      (finalEvent as EditorialEvent).actorId === reviewer?.reviewerId &&
      (finalEvent as EditorialEvent).occurredAt === reviewer?.reviewedAt &&
      validTimestamp((finalEvent as EditorialEvent).occurredAt) &&
      nonBlank((finalEvent as EditorialEvent).note);
    if (!validFinalEvent) {
      errors.push("The latest history event must match the explicit reviewer approval for the current version.");
    }
  }

  return { eligible: errors.length === 0, errors };
}

const TRANSITIONS: Record<EditorialStatus, readonly EditorialStatus[]> = {
  draft: ["pending-review", "archived"],
  "pending-review": ["changes-requested", "approved", "rejected", "archived"],
  "changes-requested": ["pending-review", "archived"],
  approved: ["archived"],
  rejected: ["draft", "archived"],
  archived: [],
};

export function transitionEditorialStatus(
  record: LessonEditorialRecord,
  next: EditorialStatus,
  actorId: string,
  occurredAt: string,
  note: string,
  reviewer?: QualifiedReviewerEvidence,
): LessonEditorialRecord {
  if (!TRANSITIONS[record.status].includes(next)) {
    throw new Error(`Invalid editorial transition: ${record.status} -> ${next}`);
  }
  if (!nonBlank(actorId) || !nonBlank(note) || !validTimestamp(occurredAt)) {
    throw new Error("A valid actor, canonical ISO timestamp and transition note are required.");
  }
  if (!followsHistory(record.history, occurredAt)) {
    throw new Error("Editorial events cannot predate the previous history event.");
  }
  const reviewerDecision = next === "approved" || next === "changes-requested" || next === "rejected";
  if (reviewerDecision) {
    const expectedDecision = next === "approved" ? "approve"
      : next === "changes-requested" ? "request-changes" : "reject";
    if (!reviewer || reviewer.decision !== expectedDecision) {
      throw new Error("An explicit reviewer decision matching the transition is required.");
    }
    if (![reviewer.reviewerId, reviewer.displayName, reviewer.qualification,
      reviewer.institutionOrAuthority, reviewer.rationale, reviewer.evidenceReference].every(nonBlank)) {
      throw new Error("Complete reviewer identity, qualification and decision evidence are required.");
    }
    if (!nonBlank(reviewer.reviewerId) || reviewer.reviewerId !== actorId) {
      throw new Error("The authenticated transition actor must match the reviewer identity.");
    }
    if (reviewer.reviewerId === record.createdBy) {
      throw new Error("The lesson author cannot make a reviewer decision on their own lesson.");
    }
    if (!validTimestamp(occurredAt) || reviewer.reviewedAt !== occurredAt) {
      throw new Error("The reviewer timestamp must match the canonical transition timestamp.");
    }
  }

  const version = record.version;
  const event: EditorialEvent = { version, from: record.status, to: next, actorId, occurredAt, note };
  return {
    ...record,
    status: next,
    reviewer: next === "approved" || next === "changes-requested" || next === "rejected" ? reviewer : undefined,
    history: [...record.history, event],
  };
}

/** Any edit creates a new draft version and removes the previous approval. */
export function createRevisedLessonVersion(
  record: LessonEditorialRecord,
  actorId: string,
  occurredAt: string,
  note: string,
  source: LessonSourceMetadata = record.source,
  reviewedContent: string = record.reviewedContent,
): LessonEditorialRecord {
  if (record.status === "archived") throw new Error("Archived lessons cannot be revised.");
  if (!nonBlank(actorId) || !nonBlank(note) || !validTimestamp(occurredAt)) {
    throw new Error("A valid actor, canonical ISO timestamp and revision note are required.");
  }
  if (!followsHistory(record.history, occurredAt)) {
    throw new Error("Editorial events cannot predate the previous history event.");
  }
  const version = record.version + 1;
  return {
    ...record,
    createdBy: actorId,
    reviewedContent,
    version,
    status: "draft",
    source,
    reviewer: undefined,
    history: [...record.history, {
      version,
      from: record.status,
      to: "draft",
      actorId,
      occurredAt,
      note,
    }],
  };
}
