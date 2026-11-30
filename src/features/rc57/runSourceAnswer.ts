import {retrieveKnowledge} from "../../zakaria-ai/knowledge/retrieval";
import {canonicalReference} from "../rc47/reviewDossier.mjs";
import {guide} from "../rc53/localGuide.mjs";
import {SOURCE_DIRECTORY,safeSourceUrl} from "../rc52/websiteSources.mjs";
import {getSurahMeta} from "../../zakaria-ai/quran/surahs";
import {sourceAnswer,type SourceMode} from "./sourceAnswer.mjs";
import type {KnowledgeCategory} from "../../zakaria-ai/knowledge/types";
export function runSourceAnswer(mode:SourceMode,query:string,category:KnowledgeCategory|"all"="all"){
 return sourceAnswer({mode,query,category},{
  retrieve:retrieveKnowledge,
  reference:q=>{const ref=canonicalReference(q);if(!ref)return null;const meta=getSurahMeta(ref.surah);if(!meta||ref.last>meta.numberOfAyahs)throw Error("Invalid reference");return ref},
  website:guide,
  websiteIds:SOURCE_DIRECTORY.filter(s=>safeSourceUrl(s.url)).map(s=>s.id)
 });
}
