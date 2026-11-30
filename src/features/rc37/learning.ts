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

/** Explicit legacy preference save. Preserve historical completion data and unknown
 * favourite IDs; reject unsupported fields rather than downgrade a newer schema. */
export function saveDuaPreferences(store:Pick<Storage,"getItem"|"setItem"|"removeItem">,expected:string|null,favorites:readonly string[],transliteration:boolean){
 const ids=new Set(DUAS.map(d=>d.id));
 if(favorites.some(id=>!ids.has(id))||new Set(favorites).size!==favorites.length||typeof transliteration!=="boolean")throw Error("Invalid session preferences.");
 let old:{favoriteIds:string[];completedDayKeys:string[];showTransliteration:boolean}={favoriteIds:[],completedDayKeys:[],showTransliteration:true};
 if(expected!==null){
  if(expected.length>100000)throw Error("Existing preferences are too large; save blocked.");
  let value:unknown;try{value=JSON.parse(expected)}catch{throw Error("Existing preferences are unreadable; save blocked.")}
  if(!value||typeof value!=="object"||Array.isArray(value))throw Error("Unsupported original preferences.");
  const v=value as Record<string,unknown>;
  if(Object.keys(v).length!==3||!Array.isArray(v.favoriteIds)||!v.favoriteIds.every(x=>typeof x==="string")||!Array.isArray(v.completedDayKeys)||!v.completedDayKeys.every(x=>typeof x==="string")||typeof v.showTransliteration!=="boolean")throw Error("Unsupported original preferences; existing data unchanged.");
  old={favoriteIds:v.favoriteIds,completedDayKeys:v.completedDayKeys,showTransliteration:v.showTransliteration};
 }
 const next=JSON.stringify({favoriteIds:[...old.favoriteIds.filter(id=>!ids.has(id)),...favorites],completedDayKeys:old.completedDayKeys,showTransliteration:transliteration});
 if(next.length>100000)throw Error("Preference limit exceeded.");
 if(store.getItem(DUA_PREF_KEY)!==expected)throw Error("Preferences changed in another tab. Reload before saving.");
 try{store.setItem(DUA_PREF_KEY,next);if(store.getItem(DUA_PREF_KEY)!==next)throw Error("Readback failed");return next}
 catch{
  let recovered=false;
  try{if(store.getItem(DUA_PREF_KEY)===next){if(expected===null)store.removeItem(DUA_PREF_KEY);else store.setItem(DUA_PREF_KEY,expected)}recovered=store.getItem(DUA_PREF_KEY)===expected}catch{}
  throw Error(recovered?"Save failed; original preferences restored.":"Save failed; original preference recovery could not be confirmed.");
 }
}
