/** Date-local, explicit-user-confirmation Salah helper. No location or remote calls. */
export const SALAH_NAMES = ["Fajr","Dhuhr","Asr","Maghrib","Isha"] as const;
export type SalahName = typeof SALAH_NAMES[number];
export type SalahEntry = {time:string;confirmed:boolean};
export type SalahDraft = Record<SalahName,SalahEntry>;
export function freshSalahDraft():SalahDraft {return {Fajr:{time:"",confirmed:false},Dhuhr:{time:"",confirmed:false},Asr:{time:"",confirmed:false},Maghrib:{time:"",confirmed:false},Isha:{time:"",confirmed:false}}}
export function localDay(date:Date):string {return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-")}
export function validTime(value:string):boolean {if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))return false;return true}
export function validSetupCount(draft:SalahDraft):number{return SALAH_NAMES.filter(name=>draft[name].confirmed&&validTime(draft[name].time)).length}
export function dueSalah(draft:SalahDraft,now:Date):SalahName[] {const hhmm=now.toTimeString().slice(0,5);return SALAH_NAMES.filter(name=>draft[name].confirmed&&validTime(draft[name].time)&&draft[name].time===hhmm)}
