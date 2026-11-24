import {normalizeReferenceDigits} from "../../zakaria-ai/safety/clientClaimGuard";
import {SURAHS,type SurahMeta} from "../../zakaria-ai/quran/surahs";
import {isValidRef} from "../../zakaria-ai/quran/parse";
export function normalizeSearch(value:string):string{
 return normalizeReferenceDigits(value).normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[’']/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
}
export function findSurahs(query:string):SurahMeta[]{
 const text=normalizeSearch(query.slice(0,100));
 if(!text)return query.trim()?[]:SURAHS.slice();
 if(/^\d+$/.test(text))return SURAHS.filter(s=>s.number===Number(text));
 const terms=text.split(/\s+/);
 return SURAHS.filter(s=>{const hay=normalizeSearch(s.name+" "+s.englishName+" "+s.englishNameTranslation);return terms.every(t=>hay.includes(t))||hay.replace(/\s/g,"").includes(text.replace(/\s/g,""));});
}
export function verseLink(surah:string,ayah:string):string|null{
 surah=normalizeReferenceDigits(surah);ayah=normalizeReferenceDigits(ayah);
 if(!/^[1-9]\d{0,2}$/.test(surah)||!/^[1-9]\d{0,2}$/.test(ayah))return null;
 const s=Number(surah),a=Number(ayah);
 return isValidRef(s,a)?"https://quran.com/"+s+":"+a:null;
}
export const QUESTION_TOPICS=["General Islamic learning","Worship","Study and recitation","Family or personal question","Financial or business question","Other"] as const;
export function scholarDraft(topic:string,question:string,context:string,reference:string):string{
 if(!QUESTION_TOPICS.some(v=>v===topic)||!question.trim()||question.length>2000||context.length>1500||reference.length>300)throw Error("Choose a topic and enter a question within the limits.");
 return ["Zakaria AI — private question preparation","Not submitted, reviewed or answered by a scholar.","Topic: "+topic,"Question: "+question.trim(),...(context.trim()?["Context: "+context.trim()]:[]),...(reference.trim()?["Reference to check: "+reference.trim()]:[]),"Please confirm the relevant evidence and explanation with a qualified scholar."].join("\n\n");
}
export const REVIEW_STEPS=["Identify the exact verse, narration or original source.","Check the source itself rather than a screenshot or forwarded message.","Check the translation, context and attribution.","Ask a qualified scholar about interpretation, authenticity or a ruling if uncertain."] as const;
