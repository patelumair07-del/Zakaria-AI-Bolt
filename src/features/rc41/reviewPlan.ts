export const REVIEW_KEY="zakaria_personal_hifz_review_v1";
export const INTERVALS=[1,2,3,5,7,10,14,21,28] as const;
export type ReviewPlan={version:1;selected:number[];reviewed:number[];daily:number;interval:number;start:string};
type Store=Pick<Storage,"getItem"|"setItem"|"removeItem">;
export function dayNumber(value:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<"2000-01-01"||value>"2099-12-31")throw Error("Choose a date from 2000 to 2099.");
 const ms=Date.parse(value+"T00:00:00Z");
 if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==value)throw Error("Invalid calendar date.");
 return ms/86400000;
}
export function dateAt(day:number){if(!Number.isInteger(day))throw Error("Invalid day.");const date=new Date(day*86400000).toISOString().slice(0,10);dayNumber(date);return date}
function juzList(value:unknown):number[]{
 if(!Array.isArray(value)||value.length>30||Array.from(value).some(n=>!Number.isInteger(n)||n<1||n>30)||new Set(value).size!==value.length)throw Error("Invalid Juz selection.");
 return [...value].sort((a,b)=>a-b);
}
export function canonicalReview(value:unknown):string{
 if(!value||typeof value!=="object"||Array.isArray(value))throw Error("Unsupported review plan.");
 const v=value as Record<string,unknown>,keys=["version","selected","reviewed","daily","interval","start"];
 if(Object.keys(v).length!==keys.length||keys.some(k=>!Object.prototype.hasOwnProperty.call(v,k))||v.version!==1||typeof v.daily!=="number"||!Number.isInteger(v.daily)||v.daily<1||v.daily>10||typeof v.interval!=="number"||!(INTERVALS as readonly number[]).includes(v.interval)||typeof v.start!=="string")throw Error("Unsupported review plan.");
 if(dayNumber(v.start)+30>dayNumber("2099-12-31"))throw Error("Choose a plan start no later than 2099-12-01.");
 return JSON.stringify({version:1,selected:juzList(v.selected),reviewed:juzList(v.reviewed),daily:v.daily,interval:v.interval,start:v.start});
}
export function blankReview(today:string):ReviewPlan{return JSON.parse(canonicalReview({version:1,selected:[],reviewed:[],daily:1,interval:3,start:today}))}
export function rotation(plan:ReviewPlan,days=7){
 const p:ReviewPlan=JSON.parse(canonicalReview(plan));
 if(!Number.isInteger(days)||days<1||days>31)throw Error("Invalid preview duration.");
 const chunks:number[][]=[];
 for(let i=0;i<p.selected.length;i+=p.daily)chunks.push(p.selected.slice(i,i+p.daily));
 const start=dayNumber(p.start);
 return Array.from({length:days},(_,i)=>({date:dateAt(start+i),juz:chunks.length?chunks[i%chunks.length]:[]}));
}
export function nextSabqi(plan:ReviewPlan){const p:ReviewPlan=JSON.parse(canonicalReview(plan));return dateAt(dayNumber(p.start)+p.interval)}
export function loadReview(store:Pick<Store,"getItem">,today:string){
 try{const raw=store.getItem(REVIEW_KEY);if(raw===null)return {raw,plan:blankReview(today),blocked:false};if(raw.length>4096)throw Error("Oversized");return {raw,plan:JSON.parse(canonicalReview(JSON.parse(raw))) as ReviewPlan,blocked:false}}
 catch{return {raw:null,plan:blankReview(today),blocked:true}}
}
export function saveReview(store:Store,expected:string|null,plan:ReviewPlan){
 const next=canonicalReview(plan);
 if(expected!==null){if(expected.length>4096)throw Error("Unsupported original plan.");canonicalReview(JSON.parse(expected))}
 if(store.getItem(REVIEW_KEY)!==expected)throw Error("Review plan changed in another tab. Reload before saving.");
 try{store.setItem(REVIEW_KEY,next);if(store.getItem(REVIEW_KEY)!==next)throw Error();return next}
 catch{let restored=false;try{if(store.getItem(REVIEW_KEY)===next){if(expected===null)store.removeItem(REVIEW_KEY);else store.setItem(REVIEW_KEY,expected)}restored=store.getItem(REVIEW_KEY)===expected}catch{}throw Error(restored?"Save failed; original plan restored.":"Save failed; recovery not confirmed.")}
}
