import type {KnowledgeCategory,KnowledgeDocument} from "../../zakaria-ai/knowledge/types";
import type {WebsiteSource} from "../rc52/websiteSources.mjs";
export type SourceDraft={category:KnowledgeCategory;language:KnowledgeDocument["language"];title:string;claim:string;sourceTitle:string;sourceReference:string;websiteId:string;reviewQuestion:string};
export function sourceDraft(v:unknown,sources:readonly WebsiteSource[]):SourceDraft;
export function validateBatch(v:unknown,sources:readonly WebsiteSource[]):SourceDraft[];
export function saveDraft(rows:unknown,draft:unknown,index:number|null,sources:readonly WebsiteSource[]):SourceDraft[];
export function encodePacket(rows:unknown,sources:readonly WebsiteSource[]):string;
export function decodePacket(raw:unknown,sources:readonly WebsiteSource[]):SourceDraft[];
export function rankApproved<T extends {id:string;title:string;content:string;sourceTitle:string;subcategory?:string}>(query:unknown,documents:readonly T[],limit?:number):T[];
