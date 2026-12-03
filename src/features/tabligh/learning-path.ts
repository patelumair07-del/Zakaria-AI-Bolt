import { tablighModule } from "../../zakaria-ai/knowledge/tabligh";
import type { KnowledgeDocument } from "../../zakaria-ai/knowledge/types";

export type TablighFramework = "six-points" | "five-amaals";
export type TablighLearningTopic = Pick<KnowledgeDocument,
  "id" | "title" | "content" | "sourceTitle" | "sourceReference" | "lastCheckedAt"
>;

const FRAMEWORKS: Record<TablighFramework, { overviewId: string; topicIds: readonly string[] }> = {
  "six-points": {
    overviewId: "tabligh-six-points-overview",
    topicIds: [
      "tabligh-six-point-imaan-kalimah",
      "tabligh-six-point-salah",
      "tabligh-six-point-ilm-dhikr",
      "tabligh-six-point-ikram-muslimeen",
      "tabligh-six-point-ikhlas-niyyah",
      "tabligh-six-point-dawah-tabligh",
    ],
  },
  "five-amaals": {
    overviewId: "tabligh-five-masjid-amaals-overview",
    topicIds: [
      "tabligh-five-amaal-monthly-jamaat",
      "tabligh-five-amaal-weekly-gasht",
      "tabligh-five-amaal-daily-taleem",
      "tabligh-five-amaal-daily-dawah",
      "tabligh-five-amaal-daily-mashwara",
    ],
  },
};

const documents = new Map(tablighModule.map((document) => [document.id, document]));

function hasSafeSourceReference(reference: KnowledgeDocument["sourceReference"]): boolean {
  if (!reference || reference.kind !== "url" || typeof reference.url !== "string") return false;
  try {
    const url = new URL(reference.url);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      !url.search && !url.hash && url.toString() === reference.url &&
      (url.hostname === "tablighi-jamaat.com" || url.hostname === "cdn.tablighi-jamaat.com");
  } catch {
    return false;
  }
}

function hasCanonicalCheckedDate(value: string | undefined): value is string {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getSourceLinkedDocument(id: string): TablighLearningTopic | undefined {
  const document = documents.get(id);
  if (!document || document.category !== "tabligh" || document.provenance !== "tabligh" ||
      document.verificationStatus !== "verified" || !hasSafeSourceReference(document.sourceReference) ||
      !hasCanonicalCheckedDate(document.lastCheckedAt)) return undefined;
  return {
    id: document.id,
    title: document.title,
    content: document.content,
    sourceTitle: document.sourceTitle,
    sourceReference: document.sourceReference,
    lastCheckedAt: document.lastCheckedAt,
  };
}

/** Only source-linked Tabligh framework records are exposed by this learning view. */
export function getTablighLearningFramework(framework: TablighFramework): {
  overview: TablighLearningTopic | undefined;
  topics: TablighLearningTopic[];
} {
  const definition = FRAMEWORKS[framework];
  return {
    overview: getSourceLinkedDocument(definition.overviewId),
    topics: definition.topicIds.flatMap((id) => {
      const topic = getSourceLinkedDocument(id);
      return topic ? [topic] : [];
    }),
  };
}

export function isTablighFramework(value: unknown): value is TablighFramework {
  return value === "six-points" || value === "five-amaals";
}
