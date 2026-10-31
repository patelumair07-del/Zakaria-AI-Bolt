import { readPublicRestJson } from "./public-rest-client.ts";
import { validateSupabaseBrowserConfig } from "./auth-client-security.ts";
import type { AuthSession } from "./account-api.ts";
import { parseChatSourceMeta, sourceReferenceMatchesUrl } from "./chat/source-validation.ts";
import type { ChatSourceMeta } from "./chat/types.ts";

export type ReviewProposalCategory =
  | "accuracy"
  | "citation"
  | "personal_ruling"
  | "safeguarding"
  | "local_information"
  | "other";

export type ReviewDecision =
  | "approved_for_editorial_follow_up"
  | "rejected"
  | "changes_requested";

export interface ReviewProposalDraft {
  category: ReviewProposalCategory;
  answerExcerpt: string;
  source?: ChatSourceMeta;
  reviewerNote?: string;
  suggestedCorrection?: string;
}

export interface ReviewAction {
  id: string;
  reviewer_id: string | null;
  decision: ReviewDecision;
  reviewer_note: string | null;
  created_at: string;
}

/** Private, append-only reviewer suggestion. NEVER published automatically. */
export interface ReviewEditDraft {
  id: string;
  proposal_id: string;
  reviewer_id: string | null;
  proposed_text: string;
  rationale: string | null;
  created_at: string;
}

export function validateReviewEditDraft(text: unknown, rationale: unknown): { proposed_text: string; rationale: string | null } {
  if (typeof text !== "string" || text.trim().length < 20 || text.trim().length > 5000) {
    throw new Error("Proposed wording must be between 20 and 5,000 characters.");
  }
  return { proposed_text: text.trim(), rationale: cleanOptionalText(rationale, 1500, "Editorial rationale") };
}

export interface ReviewProposal {
  id: string;
  submitted_by: string;
  category: ReviewProposalCategory;
  source_kind: "quran-translation" | "hadith" | null;
  source_reference: string | null;
  source_url: string | null;
  answer_excerpt: string;
  reviewer_note: string | null;
  suggested_correction: string | null;
  created_at: string;
  answer_review_actions: ReviewAction[];
  answer_review_edit_drafts: ReviewEditDraft[];
}

const CATEGORIES = new Set<ReviewProposalCategory>([
  "accuracy", "citation", "personal_ruling", "safeguarding", "local_information", "other",
]);
const DECISIONS = new Set<ReviewDecision>([
  "approved_for_editorial_follow_up", "rejected", "changes_requested",
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function cleanOptionalText(value: unknown, max: number, label: string): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") throw new Error(`${label} must be text.`);
  const cleaned = value.trim();
  if (cleaned.length > max) throw new Error(`${label} must be ${max.toLocaleString("en-GB")} characters or fewer.`);
  return cleaned || null;
}

export function validateReviewProposalDraft(input: ReviewProposalDraft): {
  category: ReviewProposalCategory;
  answer_excerpt: string;
  source_kind: "quran-translation" | "hadith" | null;
  source_reference: string | null;
  source_url: string | null;
  reviewer_note: string | null;
  suggested_correction: string | null;
} {
  if (!input || typeof input !== "object" || !CATEGORIES.has(input.category)) {
    throw new Error("Choose a valid review category.");
  }
  if (typeof input.answerExcerpt !== "string") throw new Error("The answer excerpt is required.");
  const answerExcerpt = input.answerExcerpt.trim();
  if (!answerExcerpt || answerExcerpt.length > 3000) throw new Error("The answer excerpt must be between 1 and 3,000 characters.");

  const reviewerNote = cleanOptionalText(input.reviewerNote, 1000, "Reviewer note");
  const suggestedCorrection = cleanOptionalText(input.suggestedCorrection, 2000, "Suggested correction");
  let sourceKind: "quran-translation" | "hadith" | null = null;
  let sourceReference: string | null = null;
  let sourceUrl: string | null = null;
  if (input.source !== undefined) {
    const validated = parseChatSourceMeta(input.source);
    if (!validated) throw new Error("The attached source metadata is not an approved canonical source; remove it and submit the report without a source link.");
    sourceKind = validated.sourceKind ?? null;
    sourceReference = validated.reference;
    sourceUrl = validated.sourceUrl;
  }

  return {
    category: input.category,
    answer_excerpt: answerExcerpt,
    source_kind: sourceKind,
    source_reference: sourceReference,
    source_url: sourceUrl,
    reviewer_note: reviewerNote,
    suggested_correction: suggestedCorrection,
  };
}

function getConfig() {
  try {
    const config = validateSupabaseBrowserConfig(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY,
      import.meta.env.DEV === true,
    );
    return { base: config.url, key: config.key };
  } catch {
    throw new Error("Review submission is unavailable because the public account service is not securely configured.");
  }
}

function assertSession(session: AuthSession) {
  if (!session || !UUID.test(session.user?.id ?? "") || !session.access_token || !Number.isFinite(session.expires_at) || session.expires_at <= Math.floor(Date.now() / 1000)) {
    throw new Error("Your session has expired. Sign in again before using the review workflow.");
  }
}

async function requestJson<T>(session: AuthSession, path: string, init: RequestInit = {}): Promise<T> {
  assertSession(session);
  const { base, key } = getConfig();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${base}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: key,
        Authorization: `Bearer ${session.access_token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
      signal: controller.signal,
      cache: "no-store",
      redirect: "error",
      credentials: "omit",
    });
    if (!response.ok) {
      // Do not surface raw PostgREST/database output or submitted content to the UI.
      if (response.status === 401) throw new Error("Your session has expired. Sign in again.");
      if (response.status === 403) throw new Error("This account is not authorised to perform that review action.");
      if (response.status === 404) throw new Error("The review workflow is not installed yet. Apply the latest Supabase migration.");
      if (response.status === 409) throw new Error("This review action conflicts with the current record. Refresh the queue and try again.");
      throw new Error("The review service is temporarily unavailable. Please try again later.");
    }
    if (response.status === 204) return undefined as T;
    return await readPublicRestJson(response, 8 * 1024 * 1024) as T;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("The review request timed out. Check the queue before retrying.");
    if (error instanceof Error && /^(Your session|This account|The review workflow|This review action|The review service|The review request)/.test(error.message)) throw error;
    throw new Error("Could not reach the review service. Check your connection and try again.");
  } finally {
    clearTimeout(timeout);
  }
}

export async function submitReviewProposal(session: AuthSession, draft: ReviewProposalDraft): Promise<string> {
  const payload = validateReviewProposalDraft(draft);
  const rows = await requestJson<Array<{ id: string }>>(session, "answer_review_proposals?select=id", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ submitted_by: session.user.id, ...payload }),
  });
  if (!Array.isArray(rows) || rows.length !== 1 || !UUID.test(rows[0]?.id ?? "")) {
    throw new Error("The review service did not confirm receipt. Check your submissions before retrying.");
  }
  return rows[0].id;
}

export async function getReviewerAccess(session: AuthSession): Promise<boolean> {
  const rows = await requestJson<Array<{ user_id: string }>>(
    session,
    `answer_reviewers?select=user_id&user_id=eq.${encodeURIComponent(session.user.id)}&active=eq.true&limit=1`,
  );
  return Array.isArray(rows) && rows.length === 1 && rows[0]?.user_id === session.user.id;
}

export async function listReviewProposals(session: AuthSession, offset = 0): Promise<ReviewProposal[]> {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000) throw new Error("Choose a valid review history page.");
  const rows = await requestJson<unknown>(
    session,
    `answer_review_proposals?select=id,submitted_by,category,source_kind,source_reference,source_url,answer_excerpt,reviewer_note,suggested_correction,created_at,answer_review_actions(id,reviewer_id,decision,reviewer_note,created_at),answer_review_edit_drafts(id,proposal_id,reviewer_id,proposed_text,rationale,created_at)&order=created_at.desc,id.desc&limit=50&offset=${offset}`,
  );
  if (!Array.isArray(rows) || rows.length > 50) throw new Error("The review queue returned invalid data.");
  return rows.map(parseReviewProposal);
}

function isSafeEditorialEdit(value: unknown, parentId: string): value is ReviewEditDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Record<string, unknown>;
  return UUID.test(String(draft.id ?? "")) && draft.proposal_id === parentId &&
    (draft.reviewer_id === null || UUID.test(String(draft.reviewer_id ?? ""))) &&
    typeof draft.proposed_text === "string" && draft.proposed_text.trim().length >= 20 && draft.proposed_text.length <= 5000 &&
    (draft.rationale === null || (typeof draft.rationale === "string" && draft.rationale.length <= 1500)) &&
    typeof draft.created_at === "string" && Number.isFinite(Date.parse(draft.created_at));
}

export function parseReviewProposal(value: unknown): ReviewProposal {
  if (!value || typeof value !== "object") throw new Error("The review queue returned invalid data.");
  const item = value as Record<string, unknown>;
  if (!UUID.test(String(item.id ?? "")) || !UUID.test(String(item.submitted_by ?? "")) || !CATEGORIES.has(item.category as ReviewProposalCategory) || typeof item.answer_excerpt !== "string" || item.answer_excerpt.length > 3000 || typeof item.created_at !== "string" || !Number.isFinite(Date.parse(item.created_at))) {
    throw new Error("The review queue returned invalid data.");
  }
  const optionalString = (key: string, max: number) => {
    const v = item[key];
    if (v === null || v === undefined) return null;
    if (typeof v !== "string" || v.length > max) throw new Error("The review queue returned invalid data.");
    return v;
  };
  const actionsRaw = item.answer_review_actions;
  if (!Array.isArray(actionsRaw) || actionsRaw.length > 100) throw new Error("The review queue returned invalid data.");
  const actions = actionsRaw.map((value) => {
    if (!value || typeof value !== "object") throw new Error("The review queue returned invalid data.");
    const action = value as Record<string, unknown>;
    if (!UUID.test(String(action.id ?? "")) || !(action.reviewer_id === null || UUID.test(String(action.reviewer_id ?? ""))) || !DECISIONS.has(action.decision as ReviewDecision) || typeof action.created_at !== "string" || !Number.isFinite(Date.parse(action.created_at))) throw new Error("The review queue returned invalid data.");
    const note = action.reviewer_note;
    if (!(note === null || note === undefined || (typeof note === "string" && note.length <= 1000))) throw new Error("The review queue returned invalid data.");
    return { id: String(action.id), reviewer_id: typeof action.reviewer_id === "string" ? action.reviewer_id : null, decision: action.decision as ReviewDecision, reviewer_note: typeof note === "string" ? note : null, created_at: action.created_at };
  });
  const editsRaw = item.answer_review_edit_drafts;
  if (!Array.isArray(editsRaw) || editsRaw.length > 100) throw new Error("The review queue returned invalid editorial history.");
  const edits: ReviewEditDraft[] = editsRaw.map((value: unknown) => {
    if (!isSafeEditorialEdit(value, String(item.id))) throw new Error("The review queue returned invalid editorial history.");
    return value;
  });
  const sourceKind = item.source_kind ?? null;
  if (!(sourceKind === null || sourceKind === undefined || sourceKind === "quran-translation" || sourceKind === "hadith")) throw new Error("The review queue returned invalid data.");
  const sourceReference = optionalString("source_reference", 160);
  const sourceUrl = optionalString("source_url", 500);
  // Persisted records can be malformed even when the submission form was valid.
  // Never surface a reference unless its type, label, and canonical URL agree.
  if ((sourceKind === null || sourceReference === null || sourceUrl === null) &&
      (sourceKind !== null || sourceReference !== null || sourceUrl !== null)) {
    throw new Error("The review queue returned invalid source metadata.");
  }
  if (sourceUrl !== null) {
    const safe = sourceKind === "quran-translation"
      ? /^https:\/\/api\.alquran\.cloud\/v1\/ayah\/\d{1,3}:\d{1,3}\/en\.sahih$/.test(sourceUrl)
      : sourceKind === "hadith" && /^https:\/\/sunnah\.com\/(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah):[1-9]\d{0,5}$/.test(sourceUrl);
    if (!safe || !sourceReference || !sourceReferenceMatchesUrl(sourceReference, sourceUrl)) throw new Error("The review queue returned invalid source metadata.");
  }
  return {
    id: String(item.id), submitted_by: String(item.submitted_by), category: item.category as ReviewProposalCategory,
    source_kind: sourceKind as ReviewProposal["source_kind"], source_reference: sourceReference, source_url: sourceUrl,
    answer_excerpt: item.answer_excerpt, reviewer_note: optionalString("reviewer_note", 1000),
    suggested_correction: optionalString("suggested_correction", 2000), created_at: item.created_at, answer_review_actions: actions, answer_review_edit_drafts: edits,
  };
}

export async function recordReviewDecision(session: AuthSession, proposalId: string, decision: ReviewDecision, reviewerNote?: string): Promise<void> {
  assertSession(session);
  if (!UUID.test(proposalId)) throw new Error("Choose a valid proposal from the review queue.");
  if (!DECISIONS.has(decision)) throw new Error("Choose a valid review decision.");
  const note = cleanOptionalText(reviewerNote, 1000, "Reviewer note");
  await requestJson(session, "answer_review_actions", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ proposal_id: proposalId, reviewer_id: session.user.id, decision, reviewer_note: note }),
  });
}

/** Reviewer-only draft; database RLS checks membership and forbids self-review. */
export async function submitEditorialDraft(session: AuthSession, proposalId: string, wording: string, rationale: string): Promise<string> {
  if (!UUID.test(proposalId)) throw new Error("Invalid proposal ID.");
  const validated = validateReviewEditDraft(wording, rationale);
  const rows = await requestJson<Array<{ id: string }>>(session, "answer_review_edit_drafts?select=id", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ proposal_id: proposalId, reviewer_id: session.user.id, ...validated }),
  });
  if (!Array.isArray(rows) || rows.length !== 1 || !UUID.test(rows[0]?.id ?? "")) {
    throw new Error("Could not confirm the saved editorial draft. Refresh before retrying.");
  }
  return rows[0].id;
}
