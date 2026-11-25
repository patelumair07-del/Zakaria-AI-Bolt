import {SOURCE_DIRECTORY,safeSourceUrl} from "../rc52/websiteSources.mjs";
// Deliberately separate from the live model and approved scholarly knowledge store.
const RULES=[{id:"archive",terms:/\b(?:archive[sd]?|previous month|old timetable|historical timetable)\b/u,ids:["archive","timetable"]},
{id:"salah",terms:/\b(?:salah|salaat|salat|namaz|jamaat|jamaah|jumuah|jummah|juma|friday prayer|prayer times?|timetable|iqamah|fajr|dhuhr|zuhr|asr|maghrib|isha)\b/u,ids:["timetable","home"]},
{id:"send",terms:/\b(?:send mad(?:rasah|ressah)|special educational needs|additional needs|learning support|disability|disabled|accessibility|autism|sen)\b/u,ids:["send","contact"]},
{id:"sanatayn",terms:/\b(?:sanatayn|sanatain|sanatain workshop|adult classes)\b/u,ids:["sanatayn","contact"]},
{id:"ladies",terms:/\b(?:ladies|women|sisters|female)\b/u,ids:["ladies","contact"]},
{id:"madrasah",terms:/\b(?:hifz|hifdh|hafiz|naazirah|nazara?h|nazirah|madrasah|madressah|madrasa|maktab|alimiyyah|alimiyah|admission[s]?|enrol(?:ment|lment)?|application[s]?)\b/u,ids:["madrasah","contact"]},
{id:"contact",terms:/\b(?:contact|phone|email|address|parking|visit|directions|opening|nikah|marriage|funeral|janazah|imam|scholar|event[s]?|announcement[s]?|rida)\b/u,ids:["contact","home"]},
{id:"about",terms:/\b(?:about|history|mission|values|services|community|masjid|mosque|zakaria|education centre)\b/u,ids:["about","home"]}];
export function guide(question){
 if(typeof question!=="string"||!question.trim()||question.length>500)return {status:"invalid",ids:[],message:"Enter a website question of 1–500 characters."};
 const q=question.normalize("NFKC").toLowerCase().replace(/[’'ʻʼ]/gu,"").replace(/[\u064b-\u065f\u0670]/gu,"").replace(/[\p{P}\p{S}]+/gu," ").replace(/\s+/gu," ").trim();
 if(!q)return {status:"invalid",ids:[],message:"Enter a website question of 1–500 characters."};
 const aliases=[["salah",/(?:نماز|جماعت|جمعہ|الصلاة|صلاة|الفجر|الجمعة)/u],["madrasah",/(?:مدرسہ|مدرسه|حفظ|ناظرہ|ناظرة)/u],["sanatayn",/(?:سنتین|سنتان)/u],["contact",/(?:رابطہ|رابطه|اتصال)/u]];
 const matched=RULES.filter(r=>r.terms.test(q)||aliases.some(([id,pattern])=>id===r.id&&pattern.test(q)));
 // The general "Zakaria" match is a fallback, not an extra result on every local query.
 const selected=matched.some(r=>r.id!=="about")?matched.filter(r=>r.id!=="about"):matched;
 const ordered=[...new Set(selected.flatMap(r=>r.ids))];
 // For broad queries, reserve the limited result slots for topic-specific sources.
 const priority=ordered.length>5?[...new Set([...selected.map(r=>r.ids[0]),...ordered])]:ordered;
 const ids=priority.filter(id=>SOURCE_DIRECTORY.some(s=>s.id===id&&safeSourceUrl(s.url))).slice(0,5);
 const disclaimer="This is an offline website guide, not a live timetable, service booking or religious ruling. Confirm current details directly at the source.";
 if(!ids.length)return {status:"unmatched",ids:["home","contact"],message:"I couldn't identify a relevant website section. Start with the homepage or contact the centre. "+disclaimer};
 return {status:"matched",ids,message:"These public website references may help. "+disclaimer};
}
