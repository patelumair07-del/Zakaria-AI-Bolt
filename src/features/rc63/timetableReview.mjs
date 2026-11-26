// RC63: read-only staged public-source evidence, never an authorised timetable.
export const MAX_AGE=120000;
const BASE="https://xuibdmkeuuildziobylk.supabase.co";
const URLS=["https://www.zakariamasjid.org.uk/","https://www.zakaria.org.uk/"];
const NAMES=["fajr","zuhr","asr","maghrib","isha"];
const FIELDS=["serviceDate","sourceLabel","sourceUrl","evidenceKind","mosqueApproval","verifiedAt","fetchedAt",...NAMES,"jumuah"];
const exact=(v,keys)=>!!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k));
export function londonDate(ms){
 if(!Number.isFinite(ms))throw Error("Invalid review clock.");
 const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(ms));
 const p=k=>parts.find(x=>x.type===k)?.value;return p("year")+"-"+p("month")+"-"+p("day");
}
export function reviewSnapshot(value,now){
 if(!exact(value,FIELDS)||value.evidenceKind!=="parsed-public-website-table"||value.mosqueApproval!=="not-confirmed"||!URLS.includes(value.sourceUrl)||typeof value.sourceLabel!=="string"||value.sourceLabel.length>300||value.jumuah!==null)throw Error("Unsupported timetable evidence.");
 if(value.serviceDate!==londonDate(now))throw Error("Timetable date does not match today in the UK.");
 if(typeof value.verifiedAt!=="string"||value.verifiedAt!==value.fetchedAt||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value.fetchedAt))throw Error("Missing retrieval timestamp.");
 const fetched=Date.parse(value.fetchedAt);
 if(!Number.isFinite(fetched)||new Date(fetched).toISOString()!==value.fetchedAt||fetched>now||now-fetched>MAX_AGE||londonDate(fetched)!==value.serviceDate)throw Error("Timetable evidence is stale or the clock differs.");
 const times=NAMES.map(k=>value[k]);
 if(times.some(t=>typeof t!=="string"||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t))||times.some((t,i)=>i>0&&t<=times[i-1]))throw Error("Timetable times are missing or out of order.");
 const d=new Date(value.serviceDate+"T12:00:00Z");
 if(value.serviceDate.slice(5,7)==="03"&&Number(value.serviceDate.slice(8))>=25&&d.getUTCDay()===0&&times.some(t=>t.startsWith("01:")))throw Error("Time does not exist during the UK clock change.");
 return {serviceDate:value.serviceDate,sourceUrl:value.sourceUrl,fetchedAt:value.fetchedAt,expiresAt:fetched+MAX_AGE,rows:NAMES.map((name,i)=>({name,time:times[i]})),approval:"not-confirmed"};
}
export function isCurrentSnapshot(snapshot,now){
 try{
  if(!exact(snapshot,["serviceDate","sourceUrl","fetchedAt","expiresAt","rows","approval"])||snapshot.approval!=="not-confirmed"||!Array.isArray(snapshot.rows)||snapshot.rows.length!==NAMES.length||snapshot.rows.some((r,i)=>!exact(r,["name","time"])||r.name!==NAMES[i]))return false;
  const checked=reviewSnapshot({serviceDate:snapshot.serviceDate,sourceLabel:"",sourceUrl:snapshot.sourceUrl,evidenceKind:"parsed-public-website-table",mosqueApproval:snapshot.approval,verifiedAt:snapshot.fetchedAt,fetchedAt:snapshot.fetchedAt,...Object.fromEntries(snapshot.rows.map(r=>[r.name,r.time])),jumuah:null},now);
  return checked.expiresAt===snapshot.expiresAt;
 }catch{return false}
}
export async function fetchReviewSnapshot(config,readJson,signal,fetcher=globalThis.fetch,clock=Date.now){
 if(!config||config.base!==BASE||typeof config.key!=="string"||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.key)||typeof config.token!=="string"||config.token.length<12||config.token.length>4096||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(config.token)||typeof config.current!=="function")throw Error("Staging timetable review unavailable.");
 const check=s=>{if(s.aborted||!config.current())throw Error("Timetable review session changed.")};
 check(signal);const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,12000);
 signal.addEventListener("abort",abort,{once:true});if(signal.aborted)abort();
 try{
  const response=await fetcher(BASE+"/functions/v1/zakaria-timetable-staging",{method:"GET",headers:{apikey:config.key,Authorization:"Bearer "+config.token,Accept:"application/json"},cache:"no-store",redirect:"error",credentials:"omit",signal:controller.signal});
  if(!response.ok){try{void response.body?.cancel().catch(()=>{})}catch{}throw Error("Staging source unavailable. No times supplied.")}
  try{check(controller.signal)}catch(e){try{void response.body?.cancel().catch(()=>{})}catch{}throw e;}
  const data=await readJson(response,16000,controller.signal);check(controller.signal);return reviewSnapshot(data,clock());
 }finally{clearTimeout(timer);signal.removeEventListener("abort",abort)}
}
export function reviewHandoff(snapshot,now){
 if(!isCurrentSnapshot(snapshot,now))throw Error("Snapshot expired. Retrieve fresh evidence.");
 return ["ZAKARIA AI — STAGING REVIEW ONLY","NOT AN APPROVED TIMETABLE","UK service date: "+snapshot.serviceDate,"Source: "+snapshot.sourceUrl,"Retrieved: "+snapshot.fetchedAt,"Congregation times only; beginning and Jumu’ah not supplied.",...snapshot.rows.map(r=>r.name+": "+r.time),"Confirm every entry against the original source with the masjid before any use. No publishing or reminder activation."].join("\n");
}
