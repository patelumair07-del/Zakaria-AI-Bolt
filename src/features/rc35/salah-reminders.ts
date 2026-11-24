/** Europe/London, explicit-user-confirmation Salah helper. No location or remote calls. */
export const SALAH_NAMES = ["Fajr","Dhuhr","Asr","Maghrib","Isha"] as const;
export type SalahName = typeof SALAH_NAMES[number];
export type SalahEntry = {time:string;confirmed:boolean};
export type SalahDraft = Record<SalahName,SalahEntry>;
export function freshSalahDraft():SalahDraft {return {Fajr:{time:"",confirmed:false},Dhuhr:{time:"",confirmed:false},Asr:{time:"",confirmed:false},Maghrib:{time:"",confirmed:false},Isha:{time:"",confirmed:false}}}
export function londonClock(date:Date){const p=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(date);const get=(key:string)=>p.find(v=>v.type===key)?.value??"";return {day:get("year")+"-"+get("month")+"-"+get("day"),time:get("hour")+":"+get("minute")};}
export function localDay(date:Date):string{return londonClock(date).day}
export function validTime(value:string):boolean {if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))return false;return true}
export function validSetupCount(draft:SalahDraft):number{return SALAH_NAMES.filter(name=>draft[name].confirmed&&validTime(draft[name].time)).length}
export function dueSalah(draft:SalahDraft,now:Date):SalahName[] {const hhmm=londonClock(now).time;return SALAH_NAMES.filter(name=>draft[name].confirmed&&validTime(draft[name].time)&&draft[name].time===hhmm)}
