import type {PrayerRow} from "../rc35/portablePrayers";
export type ImportDiff={prayer:number;kind:"beginning"|"congregation";before:string;after:string};
export type ImportItem={row:PrayerRow;status:"new"|"conflict"|"unchanged";changes:ImportDiff[]};
export type BatchPreview={items:ImportItem[];additions:PrayerRow[];newCount:number;conflictCount:number;unchangedCount:number};
export function parseRows(raw:string):PrayerRow[];
export function compareRows(existing:PrayerRow[],incoming:PrayerRow[]):BatchPreview;
export function coverage(rows:PrayerRow[],mosque:string,start:string,days:number):{days:{date:string;expected:number;entered:number;status:"missing"|"partial"|"complete"}[];complete:number;partial:number;missing:number};
