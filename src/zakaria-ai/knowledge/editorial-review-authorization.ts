import {
  transitionEditorialStatus,
  type EditorialStatus,
  type LessonEditorialRecord,
  type QualifiedReviewerEvidence,
} from "./editorial-review";

export interface EditorialReviewerMembership {
  userId: string;
  displayName: string;
  qualification: string;
  institutionOrAuthority: string;
  credentialEvidenceReference: string;
  grantedAt: string;
  grantedBy: string;
  active: boolean;
  revokedAt: string | null;
}

export interface ReviewerAuthorizationResult {
  authorised: boolean;
  errors: string[];
}

function nonBlank(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function canonicalTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value;
}

/**
 * Validates membership loaded from a trusted server-side store.
 * Browser-supplied membership must never be treated as authority.
 *
 * This checks provisioned membership and evidence consistency. It cannot
 * independently authenticate a scholar's credentials or religious authority.
 */
export function authoriseEditorialReviewer(input: {
  actorId: string;
  lessonAuthorId: string;
  decision: QualifiedReviewerEvidence;
  membership: EditorialReviewerMembership | null | undefined;
}): ReviewerAuthorizationResult {
  const errors: string[] = [];
  const { actorId, lessonAuthorId, decision, membership } = input;

  if (!nonBlank(actorId)) errors.push("Authenticated actor identity is required.");
  if (!nonBlank(lessonAuthorId)) errors.push("Lesson author identity is required.");
  if (!membership) return { authorised: false, errors: [...errors, "Trusted editorial reviewer membership is missing."] };

  if (!membership.active || membership.revokedAt !== null) errors.push("Editorial reviewer membership is inactive or revoked.");
  if (!nonBlank(membership.userId) || membership.userId !== actorId) errors.push("Authenticated actor does not match the provisioned reviewer membership.");
  if (!nonBlank(membership.grantedBy) || membership.grantedBy === membership.userId) errors.push("Reviewer membership must be granted by a different trusted administrator.");
  if (!canonicalTimestamp(membership.grantedAt)) errors.push("Reviewer membership grant timestamp is invalid.");
  if (!nonBlank(membership.displayName) || !nonBlank(membership.qualification) ||
      !nonBlank(membership.institutionOrAuthority) || !nonBlank(membership.credentialEvidenceReference)) {
    errors.push("Provisioned reviewer qualification and authority evidence is incomplete.");
  }
  if (decision.reviewerId !== actorId) errors.push("Decision reviewer identity does not match the authenticated actor.");
  if (decision.reviewerId === lessonAuthorId) errors.push("The lesson author cannot make a reviewer decision on their own lesson.");
  if (decision.displayName !== membership.displayName ||
      decision.qualification !== membership.qualification ||
      decision.institutionOrAuthority !== membership.institutionOrAuthority) {
    errors.push("Decision reviewer details do not match the provisioned reviewer record.");
  }
  if (!nonBlank(decision.evidenceReference) ||
      decision.evidenceReference !== membership.credentialEvidenceReference) {
    errors.push("Decision evidence reference does not match the provisioned reviewer record.");
  }
  if (!canonicalTimestamp(decision.reviewedAt) || !canonicalTimestamp(membership.grantedAt) ||
      Date.parse(decision.reviewedAt) < Date.parse(membership.grantedAt)) {
    errors.push("Reviewer decision must occur after the canonical membership grant timestamp.");
  }

  return { authorised: errors.length === 0, errors };
}

/**
 * Domain entry point after the caller has authenticated actorId and fetched
 * membership from a trusted server-side store.
 */
export function transitionWithAuthorisedReviewer(
  record: LessonEditorialRecord,
  next: Extract<EditorialStatus, "approved" | "changes-requested" | "rejected">,
  actorId: string,
  occurredAt: string,
  note: string,
  decision: QualifiedReviewerEvidence,
  membership: EditorialReviewerMembership | null | undefined,
): LessonEditorialRecord {
  const result = authoriseEditorialReviewer({
    actorId,
    lessonAuthorId: record.createdBy,
    decision,
    membership,
  });
  if (!result.authorised) throw new Error(result.errors.join(" "));
  return transitionEditorialStatus(record, next, actorId, occurredAt, note, decision);
}
