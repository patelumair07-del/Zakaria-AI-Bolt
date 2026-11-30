import type {KnowledgeCategory,KnowledgeDocument,RetrievalResult} from "../../zakaria-ai/knowledge/types";
import type {WebsiteSource} from "../rc52/websiteSources.mjs";
export type SourceMode="reviewed"|"quran"|"website"|"study";
export type EvidenceRecord={id:string;title:string;content:string;category:KnowledgeCategory;provenance:string;language:KnowledgeDocument["language"];sourceTitle:string;reference:string;reviewer:string};
export type SourceAnswer={mode:SourceMode;status:"found"|"invalid"|"unavailable";message:string;records:EvidenceRecord[];references:{label:string;url:string}[];websiteIds:string[];studyIds:string[]};
export type Dependencies={retrieve:(q:string,c?:KnowledgeCategory,limit?:number)=>RetrievalResult;reference:(q:string)=>{surah:number;first:number;last:number;label:string;url:string}|null;website:(q:string)=>{status:string;ids:readonly string[]};websiteIds:readonly string[]};
export function sourceAnswer(request:{mode:SourceMode;query:string;category?:KnowledgeCategory|"all"},deps:Dependencies):SourceAnswer;
export function studyDestination(id:string):{label:string;path:string}|null;
export function answerReport(result:SourceAnswer,sources:readonly WebsiteSource[]):string;
