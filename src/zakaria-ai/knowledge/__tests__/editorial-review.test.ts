import { describe, expect, it } from "vitest";
import {
  createRevisedLessonVersion,
  requiresQualifiedEditorialReview,
  transitionEditorialStatus,
  validateLessonEditorialRecord,
  type LessonEditorialRecord,
  type QualifiedReviewerEvidence,
} from "../editorial-review";
import { isVerified } from "../retrieval";
import type { KnowledgeDocument } from "../types";

const reviewer: QualifiedReviewerEvidence = {
  reviewerId: "reviewer-test-01",
  displayName: "Synthetic Reviewer",
  qualification: "Synthetic qualification for tests only",
  institutionOrAuthority: "Test fixture — not a real institution",
  reviewedAt: "2026-12-03T10:00:00.000Z",
  decision: "approve",
  rationale: "Synthetic approval evidence used only by automated tests.",
  evidenceReference: "test://editorial-review/1",
};
const source = {
  title: "Synthetic source",
  authorOrEditor: "Synthetic editor",
  publisher: "Synthetic publisher",
  edition: "Test edition 1",
  publicationYear: 2020,
  locator: "Chapter 1, section 1",
  identifier: "TEST-ISBN-0001",
  reference: "https://example.test/source",
  originalLanguage: "Arabic",
  representation: "translation" as const,
  translator: "Synthetic translator",
};
const approvedRecord: LessonEditorialRecord = {
  lessonId: "synthetic-doc",
  createdBy: "editor-test-01",
  reviewedContent: "Synthetic lesson content used only in automated tests.",
  version: 1,
  status: "approved",
  source,
  reviewer,
  history: [{
    version: 1,
    from: "pending-review",
    to: "approved",
    actorId: "reviewer-test-01",
    occurredAt: reviewer.reviewedAt,
    note: "Synthetic approval event.",
  }],
};

function document(overrides: Partial<KnowledgeDocument> = {}): KnowledgeDocument {
  return {
    id: "synthetic-doc",
    title: "Synthetic lesson title",
    content: "Synthetic lesson content used only in automated tests.",
    category: "islamic",
    provenance: "general-islamic",
    sourceTitle: "Synthetic source",
    sourceReference: { kind: "url", url: "https://example.test/source" },
    lastCheckedAt: "2026-12-03",
    verificationStatus: "verified",
    approved: true,
    approvedBy: "Synthetic Reviewer",
    approvedAt: reviewer.reviewedAt,
    editorialReview: approvedRecord,
    language: "en",
    createdAt: "2026-12-03",
    updatedAt: "2026-12-03",
    ...overrides,
  } as KnowledgeDocument;
}

describe("lesson editorial review eligibility", () => {
  it("requires qualified editorial review for Islamic lesson categories", () => {
    for (const category of ["islamic", "quran", "hadith", "worship"]) {
      expect(requiresQualifiedEditorialReview(category)).toBe(true);
    }
    for (const category of ["tabligh", "zakaria", "rida", "community", "other"]) {
      expect(requiresQualifiedEditorialReview(category)).toBe(false);
    }
  });

  it("accepts a complete approved record with explicit reviewer evidence", () => {
    expect(validateLessonEditorialRecord(approvedRecord)).toEqual({ eligible: true, errors: [] });
  });

  it("rejects a missing record", () => {
    expect(validateLessonEditorialRecord(undefined).eligible).toBe(false);
  });

  it("requires a lesson author identity", () => {
    const { createdBy: _createdBy, ...missingAuthor } = approvedRecord;
    const result = validateLessonEditorialRecord(missingAuthor as LessonEditorialRecord);
    expect(result.eligible).toBe(false);
    expect(result.errors).toContain("Lesson author identifier is required.");
  });

  it("rejects incomplete source metadata", () => {
    const result = validateLessonEditorialRecord({ ...approvedRecord, source: { ...source, publisher: " " } });
    expect(result.eligible).toBe(false);
    expect(result.errors).toContain("A non-empty publisher is required.");
  });

  it("requires translator identity for translated material", () => {
    const { translator: _translator, ...missingTranslator } = source;
    const result = validateLessonEditorialRecord({ ...approvedRecord, source: missingTranslator });
    expect(result.errors).toContain("Translator identity is required for translated content.");
  });

  it("rejects missing reviewer identity and qualifications", () => {
    const result = validateLessonEditorialRecord({
      ...approvedRecord,
      reviewer: { ...reviewer, reviewerId: "", qualification: "" },
    });
    expect(result.errors).toContain("A non-empty reviewer identifier is required.");
    expect(result.errors).toContain("A non-empty reviewer qualification is required.");
  });

  it("rejects absent reviewer decision date", () => {
    const result = validateLessonEditorialRecord({
      ...approvedRecord,
      reviewer: { ...reviewer, reviewedAt: "not-a-date" },
    });
    expect(result.errors).toContain("A valid ISO reviewer decision date is required.");
  });

  it("rejects changes-requested, rejected and archived records", () => {
    for (const status of ["changes-requested", "rejected", "archived", "pending-review", "draft"] as const) {
      expect(validateLessonEditorialRecord({ ...approvedRecord, status }).eligible).toBe(false);
    }
  });

  it("rejects a history that does not approve the current version", () => {
    expect(validateLessonEditorialRecord({
      ...approvedRecord,
      history: [{ ...approvedRecord.history[0], to: "pending-review" }],
    }).eligible).toBe(false);
  });

  it("binds approval to the exact reviewed lesson text", () => {
    expect(validateLessonEditorialRecord(approvedRecord, { content: "Changed lesson wording" }).eligible).toBe(false);
    expect(validateLessonEditorialRecord({ ...approvedRecord, reviewedContent: "" }).eligible).toBe(false);
  });
  it("binds approval to the exact lesson identifier", () => {
    expect(validateLessonEditorialRecord(approvedRecord, { lessonId: "another-lesson" }).eligible).toBe(false);
  });

  it("binds approval to the exact source title and location", () => {
    expect(validateLessonEditorialRecord(approvedRecord, { sourceTitle: "Different source" }).eligible).toBe(false);
    expect(validateLessonEditorialRecord(approvedRecord, { sourceReference: "https://example.test/other" }).eligible).toBe(false);
  });

  it("requires a non-empty source reference in editorial metadata", () => {
    const result = validateLessonEditorialRecord({ ...approvedRecord, source: { ...source, reference: " " } });
    expect(result.eligible).toBe(false);
    expect(result.errors).toContain("A non-empty source reference is required.");
  });
  it("rejects approval when the reviewer is also the lesson author", () => {
    const selfReview = { ...reviewer, reviewerId: "editor-test-01" };
    const result = validateLessonEditorialRecord({ ...approvedRecord, reviewer: selfReview, history: [{
      ...approvedRecord.history[0], actorId: "editor-test-01",
    }] });
    expect(result.eligible).toBe(false);
    expect(result.errors).toContain("The lesson author cannot approve their own lesson.");
    expect(() => transitionEditorialStatus(
      { ...approvedRecord, status: "pending-review", reviewer: undefined },
      "approved", "editor-test-01", reviewer.reviewedAt, "Self approval", selfReview,
    )).toThrow(/author cannot make a reviewer decision/);
  });
  it("requires an explicit approval decision", () => {
    expect(validateLessonEditorialRecord({
      ...approvedRecord,
      reviewer: { ...reviewer, decision: "request-changes" },
    }).eligible).toBe(false);
  });

  it("binds approval history to the reviewer identity and exact decision timestamp", () => {
    const mismatch = validateLessonEditorialRecord({
      ...approvedRecord,
      history: [{ ...approvedRecord.history[0], actorId: "different-reviewer" }],
    });
    expect(mismatch.eligible).toBe(false);
    expect(mismatch.errors).toContain("The latest history event must match the explicit reviewer approval for the current version.");
  });

  it("rejects an approval history whose earlier events are out of chronological order", () => {
    const earlier = {
      version: 1,
      from: "draft" as const,
      to: "pending-review" as const,
      actorId: "editor-test-01",
      occurredAt: "2026-12-03T10:01:00.000Z",
      note: "Synthetic submission event.",
    };
    const result = validateLessonEditorialRecord({
      ...approvedRecord,
      history: [earlier, approvedRecord.history[0]],
    });
    expect(result.eligible).toBe(false);
    expect(result.errors).toContain("Editorial history timestamps must be canonical and chronological.");
  });

  it("requires the approval event to transition from pending review", () => {
    const mismatch = validateLessonEditorialRecord({
      ...approvedRecord,
      history: [{ ...approvedRecord.history[0], from: "draft" }],
    });
    expect(mismatch.eligible).toBe(false);
  });

  it("requires a canonical ISO reviewer timestamp", () => {
    const mismatch = validateLessonEditorialRecord({
      ...approvedRecord,
      reviewer: { ...reviewer, reviewedAt: "2026-12-03" },
    });
    expect(mismatch.eligible).toBe(false);
  });
  it("does not allow approval without explicit reviewer evidence", () => {
    expect(() => transitionEditorialStatus(
      { ...approvedRecord, status: "pending-review", reviewer: undefined },
      "approved",
      "editor-1",
      "2026-12-03T12:00:00Z",
      "Review complete",
    )).toThrow(/explicit reviewer decision matching the transition/);
  });

  it("rejects invalid status transitions", () => {
    expect(() => transitionEditorialStatus(approvedRecord, "pending-review", "editor-1",
      "2026-12-03T12:00:00Z", "Reopen")).toThrow(/Invalid editorial transition/);
    expect(() => transitionEditorialStatus({ ...approvedRecord, status: "archived" }, "draft",
      "editor-1", "2026-12-03T12:00:00Z", "Reopen")).toThrow(/Invalid editorial transition/);
  });

  it("records changes-requested with an explicit reviewer decision", () => {
    const request = { ...reviewer, decision: "request-changes" as const };
    const result = transitionEditorialStatus(
      { ...approvedRecord, status: "pending-review", reviewer: undefined },
      "changes-requested", "reviewer-test-01", reviewer.reviewedAt, "Clarify translation", request,
    );
    expect(result.status).toBe("changes-requested");
    expect(result.history[result.history.length - 1]?.to).toBe("changes-requested");
  });

  it("binds every reviewer decision to the acting reviewer and canonical timestamp", () => {
    const pending = { ...approvedRecord, status: "pending-review" as const, reviewer: undefined };
    expect(() => transitionEditorialStatus(
      pending, "approved", "different-actor", reviewer.reviewedAt, "Review complete", reviewer,
    )).toThrow(/actor must match the reviewer identity/);
    expect(() => transitionEditorialStatus(
      pending, "approved", reviewer.reviewerId, "2026-12-03T10:01:00.000Z", "Review complete", reviewer,
    )).toThrow(/timestamp must match/);
    expect(() => transitionEditorialStatus(
      pending, "approved", reviewer.reviewerId, "2026-12-03T10:00:00Z", "Review complete",
      { ...reviewer, reviewedAt: "2026-12-03T10:00:00Z" },
    )).toThrow(/canonical transition timestamp/);
  });

  it("rejects incomplete reviewer evidence before recording a decision", () => {
    const pending = { ...approvedRecord, status: "pending-review" as const, reviewer: undefined };
    expect(() => transitionEditorialStatus(
      pending, "approved", reviewer.reviewerId, reviewer.reviewedAt, "Review complete",
      { ...reviewer, qualification: " " },
    )).toThrow(/Complete reviewer identity, qualification and decision evidence/);
  });

  it("prevents authors from making any reviewer decision, not only approval", () => {
    const pending = { ...approvedRecord, status: "pending-review" as const, reviewer: undefined };
    for (const [status, decision] of [
      ["changes-requested", "request-changes"],
      ["rejected", "reject"],
    ] as const) {
      expect(() => transitionEditorialStatus(
        pending, status, pending.createdBy, reviewer.reviewedAt, "Author cannot review",
        { ...reviewer, reviewerId: pending.createdBy, decision },
      )).toThrow(/author cannot make a reviewer decision/);
    }
  });

  it("increments version and invalidates prior approval after an edit", () => {
    const revised = createRevisedLessonVersion(
      approvedRecord, "editor-2", "2026-12-03T13:00:00.000Z", "Updated wording", undefined, "Revised lesson wording",
    );
    expect(revised.version).toBe(2);
    expect(revised.createdBy).toBe("editor-2");
    expect(revised.reviewedContent).toBe("Revised lesson wording");
    expect(revised.status).toBe("draft");
    expect(revised.reviewer).toBeUndefined();
    expect(validateLessonEditorialRecord(revised).eligible).toBe(false);
    expect(revised.history[revised.history.length - 1]?.version).toBe(2);
  });

  it("requires canonical ISO timestamps for non-review transitions", () => {
    const draft = { ...approvedRecord, status: "draft" as const, reviewer: undefined };
    expect(() => transitionEditorialStatus(
      draft, "pending-review", "editor-2", "2026-12-03T13:00:00Z", "Submit",
    )).toThrow(/canonical ISO timestamp/);
  });

  it("rejects a transition timestamp earlier than the latest history event", () => {
    const draft = { ...approvedRecord, status: "draft" as const, reviewer: undefined };
    expect(() => transitionEditorialStatus(
      draft, "pending-review", "editor-2", "2026-12-03T09:59:59.000Z", "Submit",
    )).toThrow(/cannot predate the previous history event/);
  });

  it("requires canonical and chronological timestamps for revisions", () => {
    expect(() => createRevisedLessonVersion(
      approvedRecord, "editor-2", "2026-12-03T13:00:00Z", "Updated wording",
    )).toThrow(/canonical ISO timestamp/);
    expect(() => createRevisedLessonVersion(
      approvedRecord, "editor-2", "2026-12-03T09:59:59.000Z", "Updated wording",
    )).toThrow(/cannot predate the previous history event/);
  });

  it("does not permit revisions to archived lessons", () => {
    expect(() => createRevisedLessonVersion(
      { ...approvedRecord, status: "archived" }, "editor-2", "2026-12-03T13:00:00.000Z", "Edit",
    )).toThrow(/Archived lessons/);
  });

  it("requires explicit review metadata for Islamic knowledge retrieval", () => {
    expect(isVerified(document())).toBe(true);
    expect(isVerified(document({ editorialReview: undefined }))).toBe(false);
    expect(isVerified(document({ editorialReview: { ...approvedRecord, status: "pending-review" } }))).toBe(false);
    expect(isVerified(document({ editorialReview: { ...approvedRecord, reviewer: undefined } }))).toBe(false);
  });

  it("does not impose Islamic scholarly review metadata on official directory records", () => {
    expect(isVerified(document({
      category: "zakaria",
      provenance: "official-zakaria",
      editorialReview: undefined,
    }))).toBe(true);
  });

  it("fails closed on malformed persisted editorial history without throwing", () => {
    const malformed = [
      { ...approvedRecord, history: [null] },
      { ...approvedRecord, history: [approvedRecord.history[0], null] },
      { ...approvedRecord, history: [{ occurredAt: "not-a-date" }] },
    ];
    for (const record of malformed) {
      expect(() => validateLessonEditorialRecord(record as unknown as LessonEditorialRecord)).not.toThrow();
      expect(validateLessonEditorialRecord(record as unknown as LessonEditorialRecord).eligible).toBe(false);
    }
  });

  it("fails closed when editorial history exceeds the defensive record limit", () => {
    const history = Array.from({ length: 10001 }, (_, index) => ({
      ...approvedRecord.history[0],
      occurredAt: new Date(Date.parse(reviewer.reviewedAt) + index).toISOString(),
    }));
    const record = { ...approvedRecord, history };
    expect(() => validateLessonEditorialRecord(record)).not.toThrow();
    expect(validateLessonEditorialRecord(record).eligible).toBe(false);
  });


  it("refuses transitions and revisions when persisted history is malformed", () => {
    const malformedHistories = [
      [null],
      [{ ...approvedRecord.history[0], occurredAt: "not-a-date" }],
      [
        { ...approvedRecord.history[0], occurredAt: "2026-12-03T11:00:00.000Z" },
        approvedRecord.history[0],
      ],
    ];
    for (const history of malformedHistories) {
      const record = { ...approvedRecord, status: "draft" as const, reviewer: undefined, history };
      expect(() => transitionEditorialStatus(
        record as unknown as LessonEditorialRecord,
        "pending-review",
        "editor-2",
        "2026-12-03T13:00:00.000Z",
        "Submit",
      )).toThrow(/cannot predate the previous history event/);
      expect(() => createRevisedLessonVersion(
        record as unknown as LessonEditorialRecord,
        "editor-2",
        "2026-12-03T13:00:00.000Z",
        "Revise",
      )).toThrow(/cannot predate the previous history event/);
    }
  });

  it("refuses to append to an editorial history at the defensive size limit", () => {
    const history = Array.from({ length: 10000 }, (_, index) => ({
      ...approvedRecord.history[0],
      occurredAt: new Date(Date.parse(reviewer.reviewedAt) + index).toISOString(),
    }));
    const record = { ...approvedRecord, status: "draft" as const, reviewer: undefined, history };
    expect(() => transitionEditorialStatus(
      record,
      "pending-review",
      "editor-2",
      new Date(Date.parse(reviewer.reviewedAt) + 10001).toISOString(),
      "Submit",
    )).toThrow(/cannot predate the previous history event/);
    expect(() => createRevisedLessonVersion(
      record,
      "editor-2",
      new Date(Date.parse(reviewer.reviewedAt) + 10001).toISOString(),
      "Revise",
    )).toThrow(/cannot predate the previous history event/);
  });

});
