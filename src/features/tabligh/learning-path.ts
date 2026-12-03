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

function getSourceLinkedDocument(id: string): TablighLearningTopic | undefined {
  const document = documents.get(id);
  if (!document || document.category !== "tabligh" || document.provenance !== "tabligh" ||
      document.verificationStatus !== "verified" || !document.sourceReference) return undefined;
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
