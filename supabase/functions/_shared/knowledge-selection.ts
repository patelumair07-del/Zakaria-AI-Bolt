import { hasRequiredEditorialApproval, type ServerEditorialReview } from "./editorial-review.ts";

/**
 * Shared server-side source selection for the existing community knowledge.
 * Review metadata is a gate, not evidence of scholarly or institutional approval.
 */
interface Candidate {
  id: string;
  title: string;
  content: string;
  category: string;
  provenance: string;
  keywords: readonly string[];
  approved: boolean;
  verificationStatus: string;
  approvedBy: string;
  sourceTitle: string;
  lastCheckedAt: string;
  sourceReference: { kind: string; url?: string; reference?: string };
  editorialReview?: ServerEditorialReview;
}

const RIDA_DIRECTORY = "zakaria-rida-education-listing";
const RIDA_HOSTS: Readonly<Record<string, string>> = Object.freeze({
  "rida-boys-high-school-profile": "rbhs.org.uk",
  "rida-girls-high-school-profile": "rghs.org.uk",
  "rida-early-years-nursery-profile": "ridanursery.org.uk",
});
const ZAKARIA_HOST = "www.zakariamasjid.org.uk";

// Official local pages can change. A review timestamp is not a permanent approval.
// Revalidate official Zakaria/Rida facts at least every 90 calendar days.
export const MAX_OFFICIAL_SOURCE_AGE_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isOfficialSourceReviewFresh(lastCheckedAt: string, now = Date.now()): boolean {
  if (typeof lastCheckedAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(lastCheckedAt)) return false;
  const checked = new Date(lastCheckedAt + "T00:00:00Z");
  const nowDate = new Date(now);
  if (!Number.isFinite(checked.getTime()) || checked.toISOString().slice(0, 10) !== lastCheckedAt ||
      !Number.isFinite(nowDate.getTime())) return false;
  const current = new Date(nowDate.toISOString().slice(0, 10) + "T00:00:00Z");
  const ageDays = (current.getTime() - checked.getTime()) / DAY_MS;
  return ageDays >= 0 && ageDays <= MAX_OFFICIAL_SOURCE_AGE_DAYS;
}
const TABLIGH_HOSTS = new Set(["tablighi-jamaat.com", "cdn.tablighi-jamaat.com"]);
const STOP_WORDS = new Set([
  "the", "and", "for", "are", "you", "what", "where", "when", "how", "can",
  "could", "would", "please", "tell", "me", "about", "does", "do", "is", "a",
  "an", "to", "of", "in", "at", "on", "i", "my", "we", "our", "it", "from",
  "with", "get", "find", "want", "need", "give", "show", "this", "that", "their",
  "no", "matching", "record",
]);

function normalise(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'").trim();
}

function words(value: string): string[] {
  return normalise(value).replace(/['’‘]/g, "").replace(/[^\p{L}\p{N}]/gu, " ").split(/\s+/)
    .filter(word => word.length > 2 && !STOP_WORDS.has(word));
}

export function hasReviewedChatProvenance(doc: Candidate): boolean {
  if (!hasRequiredEditorialApproval(doc.category, doc.editorialReview, {
    lessonId: doc.id,
    sourceTitle: doc.sourceTitle,
    sourceReference: doc.sourceReference?.kind === "url" ? doc.sourceReference.url : doc.sourceReference?.reference,
    content: doc.content,
  })) return false;
  if (doc.approved !== true || doc.verificationStatus !== "verified" ||
      !doc.approvedBy?.trim() || !doc.sourceTitle?.trim() ||
      !doc.title?.trim() || !doc.content?.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(doc.lastCheckedAt ?? "")) return false;
  const date = new Date(doc.lastCheckedAt + "T00:00:00Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== doc.lastCheckedAt) return false;
  // Expire official local information after 90 calendar days. This is a
  // conservative publication gate, not a claim that a page changed on day 91.
  // Tabligh educational references are not local schedules/contact records.
  if ((doc.provenance === "official-zakaria" || doc.provenance === "official-rida") &&
      !isOfficialSourceReviewFresh(doc.lastCheckedAt)) return false;
  const ref = doc.sourceReference;
  if (!ref) return false;
  if (ref.kind === "text") {
    return doc.category === "tabligh" && doc.provenance === "tabligh" &&
      typeof ref.reference === "string" && !!ref.reference.trim();
  }
  if (ref.kind !== "url" || typeof ref.url !== "string") return false;
  let url: URL;
  try { url = new URL(ref.url); } catch { return false; }
  if (url.protocol !== "https:" || url.username || url.password ||
      url.port || url.search || url.hash || url.toString() !== ref.url) return false;
  if (doc.provenance === "official-rida") {
    return doc.category === "rida" && Object.prototype.hasOwnProperty.call(RIDA_HOSTS, doc.id) &&
      RIDA_HOSTS[doc.id] === url.hostname;
  }
  if (doc.provenance === "official-zakaria") {
    return ["zakaria", "community", "rida"].includes(doc.category) &&
      url.hostname === ZAKARIA_HOST && (doc.category !== "rida" || doc.id === RIDA_DIRECTORY);
  }
  return doc.category === "tabligh" && doc.provenance === "tabligh" && TABLIGH_HOSTS.has(url.hostname);
}

function ridaTargets(question: string): string[] | null {
  const q = normalise(question);
  if (!/\b(?:rida|rbhs|rghs|ridanursery)\b/.test(q)) return null;
  const targets: string[] = [];
  if (/\b(?:boys|rbhs)\b/.test(q)) targets.push("rida-boys-high-school-profile");
  if (/\b(?:girls|rghs)\b/.test(q)) targets.push("rida-girls-high-school-profile");
  if (/\b(?:nursery|early[\s-]+years|pre[\s-]?school|ridanursery|childcare)\b/.test(q)) {
    targets.push("rida-early-years-nursery-profile");
  }
  // An unspecified Rida enquiry returns only the official directory, not
  // an arbitrary school's telephone number or another institution's details.
  return targets.length ? targets : [RIDA_DIRECTORY];
}

export function isExplicitRidaQuery(question: string): boolean {
  return ridaTargets(question) !== null;
}

/** Specific institutions are resolved before generic lexical matching. */
export function rankReviewedChatKnowledge<T extends Candidate>(
  question: string,
  documents: readonly T[],
): Array<{ doc: T; score: number }> {
  const queryTokens = [...new Set(words(question.slice(0, 2000)))];
  if (!queryTokens.length) return [];
  const reviewed = documents.filter(hasReviewedChatProvenance);
  const targets = ridaTargets(question);
  if (targets) {
    return targets.flatMap(id => {
      const doc = reviewed.find(candidate => candidate.id === id && candidate.category === "rida");
      return doc ? [{ doc, score: 100 }] : [];
    });
  }
  const q = normalise(question);
  return reviewed.filter(doc => doc.category !== "rida").map(doc => {
    const title = new Set(words(doc.title));
    const content = new Set(words(doc.content));
    const keywords = new Set(doc.keywords.flatMap(words));
    let score = 0;
    for (const token of queryTokens) {
      if (title.has(token)) score += 4;
      if (keywords.has(token)) score += 3;
      if (content.has(token)) score += 1;
    }
    if (q.length > 2 && doc.keywords.some(keyword => normalise(keyword) === q)) score += 5;
    return { doc, score };
  }).filter(item => item.score >= 3)
    .sort((a, b) => b.score - a.score || a.doc.id.localeCompare(b.doc.id)).slice(0, 3);
}

/**
 * School availability, dates, fees and appointments are not established by
 * reviewed static directory records. Do not send these questions to a model
 * as though the school had supplied an up-to-date answer.
 */
export function fixedUnverifiedRidaAnswer<T extends Candidate>(
  question: string,
  documents: readonly T[],
): string | null {
  if (!isExplicitRidaQuery(question)) return null;
  const q = normalise(question);
  const requestsChangeableFact = /\b(?:fees?|prices?|costs?|charges?|how much|term dates?|school holidays?|opening (?:times?|hours?)|closing (?:times?|hours?)|pick[\s-]?up times?|drop[\s-]?off times?|vacanc(?:y|ies)|available places?|places? available|spare places?|accepting (?:applications|pupils|children)|admissions? (?:open|closed|deadline|dates?|availability)|applications? (?:open|closed|deadline|dates?)|open days?|events?|announcements?|prayer times?|what time|timetable|schedules?|funded hours|availability|how many places)\b/.test(q) ||
    /\b(?:any|still|are there|do they have)\b[^.!?]{0,45}\b(?:places?|spaces?)\b/.test(q);
  if (!requestsChangeableFact) return null;
  const records = rankReviewedChatKnowledge(question, documents);
  const links = records.flatMap(({ doc }) => doc.sourceReference.kind === "url" && doc.sourceReference.url
    ? [doc.title + ": " + doc.sourceReference.url] : []);
  return [
    "I cannot confirm current Rida fees, admissions or place availability, schedules, events, or other changeable arrangements from the reviewed directory records. Please confirm the requested details directly with the relevant institution. I will not guess or treat older information as current.",
    ...(links.length ? ["Reviewed enquiry source(s):", ...links] : ["Please identify the relevant Rida school or nursery and contact its office directly."]),
    "A missing verified detail does not mean that a place, event or service is unavailable.",
  ].join("\n\n");
}

/**
 * Resolve short conversational follow-ups against the most recent safe user
 * question. The current wording remains the actual user message; this helper
 * only supplies a retrieval query so source selection does not lose its topic.
 */
export function resolveKnowledgeSearchQuestion(
  question: string,
  previousUserMessages: readonly string[] = [],
): string {
  const current = typeof question === "string" ? question.trim().slice(0, 2000) : "";
  const followUp = current.length <= 120 && /^(?:why(?:\s+is\s+that)?|how\s+so|what\s+does\s+(?:that|it)\s+mean|what\s+do\s+you\s+mean|explain\s+(?:that|it)?(?:\s+(?:more|further))?|tell\s+me\s+more|go\s+on|continue|give\s+(?:me\s+)?(?:an?\s+)?example|can\s+you\s+elaborate|what\s+about\s+(?:that|it)|what\s+next)[?.!\s]*$/i.test(current);
  if (!followUp) return current;

  for (let index = previousUserMessages.length - 1; index >= 0; index -= 1) {
    const previous = previousUserMessages[index];
    if (typeof previous !== "string") continue;
    const candidate = previous.trim().slice(0, 2000);
    if (!candidate || candidate.length <= 2) continue;
    const isFollowUp = candidate.length <= 120 && /^(?:why(?:\s+is\s+that)?|how\s+so|what\s+does\s+(?:that|it)\s+mean|what\s+do\s+you\s+mean|explain\s+(?:that|it)?(?:\s+(?:more|further))?|tell\s+me\s+more|go\s+on|continue|give\s+(?:me\s+)?(?:an?\s+)?example|can\s+you\s+elaborate|what\s+about\s+(?:that|it)|what\s+next)[?.!\s]*$/i.test(candidate);
    if (!isFollowUp) return candidate;
  }
  return current;
}
