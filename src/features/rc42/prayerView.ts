import {canonicalPrayers,prayerIdentity,PRAYER_NAMES,formatPrayerTime,validDate,type PrayerRecord,type PrayerRow} from "../rc35/portablePrayers";
export function localUKDate(date:Date){
 if(!Number.isFinite(date.getTime()))throw Error("Invalid date.");
 const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
 const part=(type:string)=>parts.find(p=>p.type===type)?.value;
 return part("year")+"-"+part("month")+"-"+part("day");
}
export function readPersonalPrayers(raw:string|null):PrayerRecord{
 if(raw===null)return {version:1,rows:[],format:"24",favorite:""};
 if(raw.length>2_000_000)throw Error("Saved timetable too large.");
 return JSON.parse(canonicalPrayers(JSON.parse(raw)));
}
export function datedRows(record:PrayerRecord,date:string,mosque:string){
 if(!validDate(date))throw Error("Select a valid UK service date.");
 return record.rows.filter(r=>r.date===date&&(!mosque||r.mosque.toLowerCase()===mosque.toLowerCase())).sort((a,b)=>a.mosque.localeCompare(b.mosque,"en-GB"));
}
export function prayerView(row:PrayerRow,format:"12"|"24"){
 return PRAYER_NAMES.map((name,i)=>({name,beginning:formatPrayerTime(row.times[i][0],format),congregation:formatPrayerTime(row.times[i][1],format)}));
}

/** Operate on exact saved identities; no automatic deletion or replacement. */
export function removePrayerRow(record:PrayerRecord,identity:string):PrayerRecord{
 const rows=record.rows.filter(row=>prayerIdentity(row)!==identity);
 if(rows.length!==record.rows.length-1)throw Error("Saved timetable row no longer exists or is ambiguous.");
 return JSON.parse(canonicalPrayers({...record,rows}));
}
export function prayerPreferences(record:PrayerRecord,format:"12"|"24",favorite:string):PrayerRecord{
 if(favorite!==""&&favorite!==record.favorite&&!record.rows.some(r=>r.mosque===favorite))throw Error("Choose a saved mosque.");
 return JSON.parse(canonicalPrayers({...record,format,favorite}));
}
