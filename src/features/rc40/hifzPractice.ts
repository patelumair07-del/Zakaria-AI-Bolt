import {isValidRef} from "../../zakaria-ai/quran/parse";
export function portionTarget(surah:string,start:string,end:string){
 if(![surah,start,end].every(v=>/^[1-9]\d{0,2}$/.test(v)))throw Error("Enter whole positive surah and ayah numbers.");
 const s=Number(surah),a=Number(start),b=Number(end);
 if(!isValidRef(s,a)||!isValidRef(s,b)||a>b)throw Error("Choose a valid ascending range within one surah.");
 return {surah:s,start:a,end:b,count:b-a+1,url:"https://quran.com/"+s+"/"+a+(a===b?"":"-"+b)};
}
export type PracticeClock={elapsed:number;startedAt:number|null};
export function elapsedMs(clock:PracticeClock,now:number){
 return clock.elapsed+(clock.startedAt===null?0:Math.max(0,now-clock.startedAt));
}
export function pauseClock(clock:PracticeClock,now:number):PracticeClock{return {elapsed:elapsedMs(clock,now),startedAt:null}}
export function resumeClock(clock:PracticeClock,now:number):PracticeClock{return clock.startedAt===null?{elapsed:clock.elapsed,startedAt:now}:clock}
export function displayClock(ms:number){const seconds=Math.floor(Math.max(0,ms)/1000);return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")}
