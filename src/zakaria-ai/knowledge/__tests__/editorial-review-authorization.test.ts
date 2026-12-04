import { describe, expect, it } from "vitest";
import type { LessonEditorialRecord, QualifiedReviewerEvidence } from "../editorial-review";
import {
  authoriseEditorialReviewer,
  transitionWithAuthorisedReviewer,
  type EditorialReviewerMembership,
} from "../editorial-review-authorization";

const decision: QualifiedReviewerEvidence = {
  reviewerId: "reviewer-02",
  displayName: "Synthetic reviewer",
  qualification: "Synthetic qualification for tests only",
  institutionOrAuthority: "Synthetic test authority",
  reviewedAt: "2026-12-03T10:00:00.000Z",
  decision: "approve",
  rationale: "Synthetic test rationale.",
  evidenceReference: "test://reviewer-credentials/02",
};

const membership: EditorialReviewerMembership = {
  userId: "reviewer-02",
  displayName: decision.displayName,
  qualification: decision.qualification,
  institutionOrAuthority: decision.institutionOrAuthority,
  credentialEvidenceReference: "test://credential-records/reviewer-02",
  grantedAt: "2026-12-03T09:00:00.000Z",
  grantedBy: "trusted-admin-01",
  active: true,
  revokedAt: null,
};

const pendingLesson: LessonEditorialRecord = {
  lessonId: "synthetic-lesson",
  createdBy: "author-01",
  reviewedContent: "Synthetic lesson body used only in automated tests.",
  version: 1,
  status: "pending-review",
  source: {
    title: "Synthetic source",
    authorOrEditor: "Synthetic editor",
    publisher: "Synthetic publisher",
    edition: "Test edition",
    publicationYear: 2020,
    locator: "Chapter 1",
    identifier: "TEST-001",
    reference: "test://source/1",
    originalLanguage: "Arabic",
    representation: "translation",
    translator: "Synthetic translator",
  },
  history: [{
    version: 1,
    from: "draft",
    to: "pending-review",
    actorId: "author-01",
    occurredAt: "2026-12-03T08:00:00.000Z",
    note: "Submitted for review.",
  }],
};

describe("trusted Islamic editorial reviewer authorisation", () => {
  it("accepts a complete active membership provisioned by another administrator", () => {
    expect(authoriseEditorialReviewer({
      actorId: "reviewer-02",
      lessonAuthorId: "author-01",
      decision,
      membership,
    })).toEqual({ authorised: true, errors: [] });
  });

  it("fails closed when no trusted membership was loaded", () => {
    const result = authoriseEditorialReviewer({
      actorId: "reviewer-02", lessonAuthorId: "author-01", decision, membership: undefined,
    });
    expect(result.authorised).toBe(false);
    expect(result.errors).toContain("Trusted editorial reviewer membership is missing.");
  });

  it("rejects a client-supplied identity that does not match the authenticated actor", () => {
    const result = authoriseEditorialReviewer({
      actorId: "ordinary-user", lessonAuthorId: "author-01", decision, membership,
    });
    expect(result.authorised).toBe(false);
    expect(result.errors).toContain("Authenticated actor does not match the provisioned reviewer membership.");
  });

  it("rejects inactive and revoked reviewer memberships", () => {
    for (const revoked of [
      { ...membership, active: false },
      { ...membership, revokedAt: "2026-12-03T09:30:00.000Z" },
    ]) {
      expect(authoriseEditorialReviewer({
        actorId: "reviewer-02", lessonAuthorId: "author-01", decision, membership: revoked,
      }).authorised).toBe(false);
    }
  });

  it("fails closed when the database membership active flag is malformed", () => {
    const malformed = { ...membership, active: 1 } as unknown as EditorialReviewerMembership;
    const result = authoriseEditorialReviewer({
      actorId: "reviewer-02", lessonAuthorId: "author-01", decision, membership: malformed,
    });
    expect(result.authorised).toBe(false);
    expect(result.errors).toContain("Editorial reviewer membership is inactive, revoked or malformed.");
  });

  it("rejects self-granted reviewer membership", () => {
    const result = authoriseEditorialReviewer({
      actorId: "reviewer-02", lessonAuthorId: "author-01", decision,
      membership: { ...membership, grantedBy: "reviewer-02" },
    });
    expect(result.authorised).toBe(false);
    expect(result.errors).toContain("Reviewer membership must be granted by a different trusted administrator.");
  });

  it("rejects a non-canonical membership grant timestamp", () => {
    const result = authoriseEditorialReviewer({
      actorId: "reviewer-02", lessonAuthorId: "author-01", decision,
      membership: { ...membership, grantedAt: "2026-12-03T09:00:00Z" },
    });
    expect(result.authorised).toBe(false);
    expect(result.errors).toContain("Reviewer membership grant timestamp is invalid.");
  });

  it("rejects incomplete provisioned qualification evidence", () => {
    const result = authoriseEditorialReviewer({
      actorId: "reviewer-02", lessonAuthorId: "author-01", decision,
      membership: { ...membership, credentialEvidenceReference: " " },
    });
    expect(result.authorised).toBe(false);
    expect(result.errors).toContain("Provisioned reviewer qualification and authority evidence is incomplete.");
  });

  it("keeps credential evidence separate from evidence for an individual lesson decision", () => {
    expect(authoriseEditorialReviewer({
      actorId: "reviewer-02", lessonAuthorId: "author-01", decision, membership,
    }).authorised).toBe(true);
    const result = authoriseEditorialReviewer({
      actorId: "reviewer-02", lessonAuthorId: "author-01",
      decision: { ...decision, evidenceReference: " " }, membership,
    });
    expect(result.authorised).toBe(false);
    expect(result.errors).toContain("A review-specific evidence reference is required for the decision.");
  });

  it("rejects decision metadata that differs from provisioned membership", () => {
    const result = authoriseEditorialReviewer({
      actorId: "reviewer-02", lessonAuthorId: "author-01",
      decision: { ...decision, qualification: "Changed client claim" }, membership,
    });
    expect(result.authorised).toBe(false);
    expect(result.errors).toContain("Decision reviewer details do not match the provisioned reviewer record.");
  });

  it("rejects a decision timestamp before reviewer membership was granted", () => {
    const result = authoriseEditorialReviewer({
      actorId: "reviewer-02", lessonAuthorId: "author-01",
      decision: { ...decision, reviewedAt: "2026-12-03T08:30:00.000Z" }, membership,
    });
    expect(result.authorised).toBe(false);
    expect(result.errors).toContain("Reviewer decision must occur after the canonical membership grant timestamp.");
  });

  it("rejects the lesson author even if a separate membership row exists", () => {
    const selfDecision = { ...decision, reviewerId: "author-01" };
    const selfMembership = { ...membership, userId: "author-01" };
    const result = authoriseEditorialReviewer({
      actorId: "author-01", lessonAuthorId: "author-01",
      decision: selfDecision, membership: selfMembership,
    });
    expect(result.authorised).toBe(false);
    expect(result.errors).toContain("The lesson author cannot make a reviewer decision on their own lesson.");
  });

  it("rejects a transition timestamp that differs from the review evidence timestamp", () => {
    expect(() => transitionWithAuthorisedReviewer(
      pendingLesson, "approved", "reviewer-02", "2026-12-03T10:01:00.000Z",
      "Synthetic timestamp mismatch.", decision, membership,
    )).toThrow(/reviewer timestamp must match the canonical transition timestamp/);
  });

  it("rejects a decision whose declared outcome does not match the requested transition", () => {
    expect(() => transitionWithAuthorisedReviewer(
      pendingLesson, "rejected", "reviewer-02", decision.reviewedAt,
      "Synthetic rejection mismatch.", decision, membership,
    )).toThrow(/explicit reviewer decision matching the transition/);
  });

  it("only transitions a lesson after trusted reviewer authorisation", () => {
    const approved = transitionWithAuthorisedReviewer(
      pendingLesson, "approved", "reviewer-02", decision.reviewedAt,
      "Synthetic approval for test only.", decision, membership,
    );
    expect(approved.status).toBe("approved");
    expect(approved.reviewer?.reviewerId).toBe("reviewer-02");
    expect(approved.history[approved.history.length - 1]?.actorId).toBe("reviewer-02");
    expect(() => transitionWithAuthorisedReviewer(
      pendingLesson, "approved", "ordinary-user", decision.reviewedAt,
      "Should fail.", decision, membership,
    )).toThrow(/does not match the provisioned reviewer membership/);
  });
});
