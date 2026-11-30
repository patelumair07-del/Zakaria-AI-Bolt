import { suggestStudyIntent, type StudyIntent } from "./intelligence/intent-router";
import { getVerifiedModuleStatus } from "../../zakaria-ai/knowledge/retrieval";
import type { KnowledgeCategory } from "../../zakaria-ai/knowledge/types";

export interface ChatAnswerPolicy {
  intent: StudyIntent;
  requiresReviewedSources: boolean;
  category: KnowledgeCategory | null;
  verifiedRecordCount: number;
  allowModel: boolean;
  message: string | null;
}

function categoryFor(intent: StudyIntent, input: string): KnowledgeCategory | null {
  switch (intent) {
    case "quran_source": return "quran";
    case "hadith_source": return "hadith";
    case "islamic_knowledge": return "islamic";
    case "worship_practice": return "worship";
    case "tabligh_dawah": return "tabligh";
    case "masjid_services":
    case "community_information": return "zakaria";
    case "education_information": return /\brida\b|رضا\s*(?:بوائز|گرلز)/iu.test(input) ? "rida" : "zakaria";
    case "community_support":
    case "wellbeing_support": return "community";
    default: return null;
  }
}

const CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  islamic: "general Islamic knowledge",
  quran: "Qur'an",
  hadith: "Hadith",
  worship: "worship and practice",
  tabligh: "Tabligh and Da'wah",
  zakaria: "Zakaria Masjid and community",
  rida: "Rida education",
  community: "community support",
};

/**
 * The general chat is not yet connected to reviewed-record retrieval.
 * Therefore source-sensitive questions must use the separate source-first
 * assistant instead of being sent to a model or answered by keyword demos.
 */
export function evaluateChatAnswerPolicy(input: string): ChatAnswerPolicy {
  const suggestion = suggestStudyIntent(input);
  if (!suggestion.requiresReviewedSources) {
    return {
      intent: suggestion.intent,
      requiresReviewedSources: false,
      category: null,
      verifiedRecordCount: 0,
      allowModel: true,
      message: null,
    };
  }

  const category = categoryFor(suggestion.intent, input);
  const status = getVerifiedModuleStatus();
  const verifiedRecordCount = category ? status[category] : 0;
  const categoryLabel = category ? CATEGORY_LABELS[category] : "reviewed";
  const availability = verifiedRecordCount > 0
    ? `There are ${verifiedRecordCount} verified record(s) in the ${categoryLabel} library, but the main chat is not yet connected to retrieve and quote them safely.`
    : `The ${categoryLabel} knowledge library currently has no verified records.`;

  let nextStep = "Open the Source-first assistant above and search the reviewed library. If it has no matching record, no answer will be generated.";
  if (suggestion.intent === "quran_source") {
    nextStep = "Use the Source-first assistant's exact Qur'an reference mode for reference-number navigation, or search the reviewed library. It does not retrieve verse text or tafsir.";
  } else if (["masjid_services", "community_information", "education_information", "community_support", "wellbeing_support"].includes(suggestion.intent)) {
    nextStep = "Use the offline Zakaria website guide or Source-first assistant for listed references. Confirm current services and availability directly with an authorised source.";
  } else if (suggestion.intent === "tabligh_dawah") {
    nextStep = "Search the reviewed Tabligh category in the Source-first assistant. If no approved record matches, ask a qualified local scholar or authorised teacher.";
  } else {
    nextStep = "Search the relevant reviewed category in the Source-first assistant. If no approved record matches, consult a qualified scholar.";
  }

  return {
    intent: suggestion.intent,
    requiresReviewedSources: true,
    category,
    verifiedRecordCount,
    allowModel: false,
    message: `I have recognised this as a ${suggestion.intent.replace(/_/g, " ")} question, but I won't guess or send it to an ungrounded AI response. ${availability} ${nextStep}`,
  };
}
