
/** Recovered from the indexed RC23 standalone source, lines 554–567 and 1583–1634.
 * The RC31 binary remains unavailable. Unknown schema fields fail closed rather
 * than being discarded. User-entered dates and times are not official data. */
export const PRAYER_KEY="zakaria_portable_prayers_v1";
export const PRAYER_NAMES=["Fajr","Dhuhr","Asr","Maghrib","Isha","Jumu’ah"] as const;
export type PrayerRow={mosque:string;date:string;times:string[][]};
export type PrayerRecord={version:1;rows:PrayerRow[];format:"12"|"24";favorite:string};
export function blankPrayerTimes():string[][]{return PRAYER_NAMES.map(()=>["",""])}
export function blankPrayers():PrayerRecord{return {version:1,rows:[],format:"24",favorite:""}}
function object(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==="object"&&!Array.isArray(v)}
function known(v:Record<string,unknown>,keys:string[]){return Object.keys(v).every(k=>keys.includes(k))}
export function validDate(date:unknown):date is string{
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 const d=new Date(date+"T12:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===date;
}
function isFriday(date:string){return new Date(date+"T12:00:00Z").getUTCDay()===5}
function nonexistent(date:string,time:string){
 return time.startsWith("01:")&&date.slice(5,7)==="03"&&Number(date.slice(8))>=25&&new Date(date+"T12:00:00Z").getUTCDay()===0;
}
export function prayerIdentity(row:Pick<PrayerRow,"mosque"|"date">){return JSON.stringify([row.mosque.trim().toLowerCase(),row.date])}
export function canonicalPrayers(value:unknown):string{
 if(!object(value)||!known(value,["version","rows","format","favorite"])||value.version!==1||!Array.isArray(value.rows)||value.rows.length>3660)throw Error("Invalid portable prayer record.");
 if(value.format!==undefined&&value.format!=="12"&&value.format!=="24")throw Error("Unknown prayer time format.");
 if(value.favorite!==undefined&&(typeof value.favorite!=="string"||value.favorite.length>80))throw Error("Invalid favorite mosque.");
 const seen=new Set<string>();
 const rows=value.rows.map((row:unknown):PrayerRow=>{
  if(!object(row)||!known(row,["mosque","date","times"])||typeof row.mosque!=="string"||!row.mosque.trim()||row.mosque.length>80||!validDate(row.date)||!Array.isArray(row.times)||row.times.length!==6)throw Error("Invalid mosque, date or prayer times.");
  const mosque=row.mosque.trim(),date=row.date,key=prayerIdentity({mosque,date});
  if(seen.has(key))throw Error("Duplicate mosque and date.");seen.add(key);
  const times=row.times.map((pair:unknown,i:number):string[]=>{
   if(!Array.isArray(pair)||pair.length!==2||pair.some(t=>typeof t!=="string"||(t!==""&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t))))throw Error("Use valid 24-hour times.");
   if(i===5&&pair.some(Boolean)&&!isFriday(date))throw Error("Jumu’ah requires a Friday date.");
   if(pair.some(t=>nonexistent(date,t)))throw Error("Time does not exist on this UK date (clock change).");
   if(pair[0]&&pair[1]&&pair[1]<pair[0])throw Error("Congregation time cannot precede beginning time.");
   return [...pair];
  });
  return {mosque,date,times};
 });
 const canonical=JSON.stringify({version:1,rows,format:value.format??"24",favorite:value.favorite??""});
 if(canonical.length>2_000_000)throw Error("Prayer record exceeds original storage limit.");
 return canonical;
}
export function formatPrayerTime(time:string,format:"12"|"24"){if(!time)return "—";if(format==="24")return time;const h=Number(time.slice(0,2));return (h%12||12)+":"+time.slice(3)+(h<12?" am":" pm")}
