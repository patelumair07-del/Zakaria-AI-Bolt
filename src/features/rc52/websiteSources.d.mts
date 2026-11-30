export type SourceGroup="Salah"|"Education"|"Community";
export type WebsiteSource={readonly id:string;readonly group:SourceGroup;readonly title:string;readonly url:string;readonly description:string;readonly keywords:string};
export const SOURCE_REVIEW_DATE:string;
export const SOURCE_DIRECTORY:readonly WebsiteSource[];
export function safeSourceUrl(value:unknown):boolean;
export function searchSources(query:unknown,group?:string):WebsiteSource[];
