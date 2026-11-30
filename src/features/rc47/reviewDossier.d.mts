export type ReviewKind="quran"|"hadith"|"fiqh"|"other";
export type ReviewEntry={kind:ReviewKind;claim:string;notes:string;source:string;question:string;reference:string;checks:boolean[]};
export function canonicalReference(s:string):{surah:number;first:number;last:number;label:string;url:string}|null;
export function validateEntry(input:ReviewEntry):ReviewEntry;
export function updateDossier(items:ReviewEntry[],input:ReviewEntry,index?:number|null):ReviewEntry[];
export function removeDossier(items:ReviewEntry[],index:number):ReviewEntry[];
export function summarizeDossier(items:ReviewEntry[]):{items:number;checks:number;totalChecks:number;questions:number;linkedReferences:number};
export function exportDossier(items:ReviewEntry[]):string;
