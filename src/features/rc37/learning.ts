import archive from "./recoveredLearning.json";
import {isValidRef} from "../../zakaria-ai/quran/parse";
import {normalizeSearch} from "../rc36/referenceTools";
export const DUAS=archive.duas, REFLECTIONS=archive.reflections;
export const CATEGORIES=[...new Set(DUAS.map(d=>d.category))].sort();
export const DUA_PREF_KEY="zakaria-ai.daily-dua.preferences.v1";
export function quranSourceValid(url:string){
 const m=/^https:\/\/quran\.com\/(\d+)\/(\d+)(?:-(\d+))?$/.exec(url);
 if(!m)return false;const s=Number(m[1]),a=Number(m[2]),b=Number(m[3]??m[2]);
 return a<=b&&isValidRef(s,a)&&isValidRef(s,b);
}
export function filterDuas(query:string,category:string,favorites:readonly string[],only=false){
 const terms=normalizeSearch(query.slice(0,100)).split(/\s+/).filter(Boolean);
 return DUAS.filter(d=>(category==="all"||d.category===category)&&(!only||favorites.includes(d.id))&&terms.every(t=>normalizeSearch([d.title,d.arabic,d.transliteration,d.meaning,d.reference,d.category].join(" ")).includes(t)));
}
export function dayIndex(date:Date,length:number){
 if(!Number.isFinite(date.getTime())||!Number.isInteger(length)||length<1)throw Error("Invalid rotation");
 const p=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
 const n=(k:string)=>Number(p.find(v=>v.type===k)?.value);
 return Math.floor((Date.UTC(n("year"),n("month")-1,n("day"))-Date.UTC(n("year"),0,1))/86400000)%length;
}
export function readDuaPreferences(raw:string|null){
 const blank={favorites:[] as string[],transliteration:true,warning:""};
 if(raw===null)return blank;
 try{if(raw.length>100000)throw Error();const v=JSON.parse(raw);if(!v||!Array.isArray(v.favoriteIds)||typeof v.showTransliteration!=="boolean")throw Error();
 const valid=new Set(DUAS.map(d=>d.id));return {favorites:[...new Set<string>(v.favoriteIds.filter((x:unknown)=>typeof x==="string"&&valid.has(x)))],transliteration:v.showTransliteration,warning:""};
 }catch{return {...blank,warning:"Original preferences could not be read. Existing saved data was not modified."}}
}
export const HADITH_STEPS=["Record the exact wording and where you found it.","Locate the collection, book and narration number; numbering can vary.","Compare wording, translation and context with the original source.","Ask a qualified scholar about authenticity, interpretation and application."];
export function changeCounter(count:number,delta:1|-1){return Math.max(0,Math.min(99999,count+delta))}
