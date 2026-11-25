// RC58 private portfolio transfer and deterministic follow-up planning.
const FORMAT="zakaria-ai-encrypted-review-portfolio";
const AAD="zakaria-ai/review-portfolio/v1";
const ITERATIONS=600000;
const MAX=50000;
const PRIORITY=["teacher","repeat","prompted","unreviewed","independent"];
const exact=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(o,k));
function b64(bytes){return btoa(String.fromCharCode(...bytes))}
function unb64(value,max){if(typeof value!=="string"||value.length>max||value.length%4||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value))throw Error("Invalid encrypted portfolio encoding.");const bytes=Uint8Array.from(atob(value),c=>c.charCodeAt(0));if(b64(bytes)!==value)throw Error("Noncanonical encoding.");return bytes}
function cryptoReady(){return !!globalThis.crypto?.subtle&&typeof globalThis.crypto.getRandomValues==="function"}
function requirePass(pass){if(typeof pass!=="string"||pass.length<12||pass.length>256)throw Error("Use a 12–256 character passphrase.");if(!cryptoReady())throw Error("Secure cryptography unavailable. No plaintext fallback.")}
async function keyFor(pass,salt,usage){requirePass(pass);const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(pass),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:ITERATIONS,hash:"SHA-256"},key,{name:"AES-GCM",length:256},false,[usage])}
export function parseEnvelope(raw){
 if(typeof raw!=="string"||raw.length>MAX)throw Error("Invalid or oversized encrypted portfolio.");
 let o;try{o=JSON.parse(raw)}catch{throw Error("Invalid encrypted portfolio JSON.")}
 if(!exact(o,["format","version","cipher","kdf","iterations","salt","iv","payload"])||o.format!==FORMAT||o.version!==1||o.cipher!=="AES-256-GCM"||o.kdf!=="PBKDF2-SHA256"||o.iterations!==ITERATIONS)throw Error("Unsupported encrypted portfolio format.");
 const salt=unb64(o.salt,24),iv=unb64(o.iv,16),payload=unb64(o.payload,MAX);
 if(salt.length!==16||iv.length!==12||payload.length<17||payload.length>24016)throw Error("Invalid encrypted portfolio parameters.");
 return {salt,iv,payload}
}
export async function encryptPortfolio(raw,pass){
 requirePass(pass);if(typeof raw!=="string"||!raw.length||raw.length>24000)throw Error("Invalid portfolio text.");
 const plain=new TextEncoder().encode(raw);if(plain.length>24000)throw Error("Portfolio too large.");
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await keyFor(pass,salt,"encrypt");
 const payload=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:new TextEncoder().encode(AAD),tagLength:128},key,plain));
 return JSON.stringify({format:FORMAT,version:1,cipher:"AES-256-GCM",kdf:"PBKDF2-SHA256",iterations:ITERATIONS,salt:b64(salt),iv:b64(iv),payload:b64(payload)})
}
export async function decryptPortfolio(raw,pass){
 requirePass(pass);const {salt,iv,payload}=parseEnvelope(raw);const key=await keyFor(pass,salt,"decrypt");
 try{const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:new TextEncoder().encode(AAD),tagLength:128},key,payload);return new TextDecoder("utf-8",{fatal:true}).decode(plain)}catch{throw Error("Wrong passphrase or modified portfolio. No records changed.")}
}
export function buildFollowUp(entries,resolve,validate,budget){
 if(!Number.isInteger(budget)||budget<5||budget>120||budget%5)throw Error("Choose 5–120 minutes in five-minute steps.");
 const list=validate(entries,resolve),unique=new Map();
 for(const entry of list){
  const round=resolve(entry.target);
  entry.marks.forEach((mark,i)=>{
   const course=entry.target.course;
   const itemKey=course==="hifz"?"hifz:"+round.items[i]:course+":"+i;
   const previous=unique.get(itemKey),stage=course==="hifz"?entry.target.stage:null;
   if(previous){previous.observations++;if(stage&&!previous.stages.includes(stage))previous.stages.push(stage);if(PRIORITY.indexOf(mark)<PRIORITY.indexOf(previous.mark))previous.mark=mark;}
   else unique.set(itemKey,{id:itemKey,course,label:round.items[i],mark,stages:stage?[stage]:[],observations:1});
  });
 }
 const ordered=[...unique.values()].filter(x=>x.mark!=="independent").sort((a,b)=>PRIORITY.indexOf(a.mark)-PRIORITY.indexOf(b.mark)||(a.id<b.id?-1:a.id>b.id?1:0));
 const teacher=ordered.filter(x=>x.mark==="teacher"),practice=ordered.filter(x=>x.mark!=="teacher");
 // One five-minute suggestion per item. Teacher questions remain a separate queue.
 const scheduled=practice.slice(0,budget/5),remaining=practice.slice(budget/5);
 return {unique:unique.size,observations:list.reduce((n,e)=>n+e.marks.length,0),teacher,scheduled,remaining,plannedMinutes:scheduled.length*5,budget}
}
export function followUpText(plan){
 return ["Zakaria AI — personal follow-up plan","Self-reported observations only. Five-minute blocks are suggestions, not teacher assignments.","Teacher questions: "+plan.teacher.length,...plan.teacher.map(x=>x.course+": "+x.label+" — ask teacher"),"Practice: "+plan.plannedMinutes+" / "+plan.budget+" min",...plan.scheduled.map(x=>x.course+": "+x.label+" — "+x.mark+" (5 min)"),"Remaining: "+plan.remaining.length,...plan.remaining.map(x=>x.course+": "+x.label+" — "+x.mark)].join("\n")
}
