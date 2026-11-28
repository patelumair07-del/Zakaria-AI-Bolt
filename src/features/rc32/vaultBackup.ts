/**
 * RC9 interoperable AES-256-GCM local backups: seven recovered record types plus the RC98 Dawah conversation planner.
 * Unknown prayer schemas remain blocked; RC31 exact-file parity is not certified.
 * No network, key persistence, hidden uploads or plaintext fallback.
 */
import {PRAYER_KEY,blankPrayers} from "../rc35/portablePrayers";
import {LEGACY_KEYS,BACKUP_KEYS,canonicalRecord,readLegacy,blankStudy,blankDawah,type LocalStore} from "./legacyRecords";
import {DAWAH_CONVERSATION_KEY,parseDawahConversation} from "../rc98/dawahConversation.mjs";
const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
const AAD=enc.encode("zakaria-ai/personal-vault/v1");
const MAX_FILE_BYTES=4_200_000,MAX_PLAINTEXT=2_400_000;
const FORMAT_KEYS=["kind","version","cipher","kdf","iterations","salt","iv","payload"];
const allowed=new Set<string>(BACKUP_KEYS);
export type EncryptedEnvelope={
 kind:"zakaria-ai-local-encrypted-vault";version:1;cipher:"AES-256-GCM";kdf:"PBKDF2-SHA256";
 iterations:310000;salt:string;iv:string;payload:string;
};
export type PreviewRow={key:string;status:"missing"|"identical"|"conflict"|"blocked";original:string|null;canonical:string};
export function secureCryptoAvailable(){return typeof globalThis.crypto!=="undefined"&&!!crypto.subtle&&!!crypto.getRandomValues}
function requirePassphrase(pass:string){
 if(typeof pass!=="string"||pass.length<12||pass.length>256)throw Error("Use a 12–256 character backup passphrase.");
 if(!secureCryptoAvailable())throw Error("Secure browser cryptography unavailable; no plaintext fallback.");
}
function toBase64(bytes:Uint8Array):string{
 let result="";for(let i=0;i<bytes.length;i+=8192)result+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(result);
}
function fromBase64(value:unknown,maxChars:number):Uint8Array{
 if(typeof value!=="string"||value.length>maxChars||value.length%4!==0||!(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/).test(value))
  throw Error("Invalid encrypted backup data.");
 const decoded=atob(value),bytes=Uint8Array.from(decoded,char=>char.charCodeAt(0));
 if(toBase64(bytes)!==value)throw Error("Noncanonical encrypted backup encoding.");
 return bytes;
}
export function parseVault(text:string):{salt:Uint8Array;iv:Uint8Array;payload:Uint8Array}{
 if(typeof text!=="string"||text.length>MAX_FILE_BYTES||enc.encode(text).byteLength>MAX_FILE_BYTES)throw Error("Encrypted backup exceeds 4.2 MB limit.");
 let data:unknown;try{data=JSON.parse(text)}catch{throw Error("Not a valid encrypted JSON file.")}
 if(typeof data!=="object"||data===null||Array.isArray(data))throw Error("Invalid encrypted vault structure.");
 const obj=data as Record<string,unknown>;
 if(Object.keys(obj).length!==8||FORMAT_KEYS.some(key=>!Object.prototype.hasOwnProperty.call(obj,key))||
    obj.kind!=="zakaria-ai-local-encrypted-vault"||obj.version!==1||
    obj.cipher!=="AES-256-GCM"||obj.kdf!=="PBKDF2-SHA256"||obj.iterations!==310000)
  throw Error("Unsupported RC9 encrypted backup format.");
 const salt=fromBase64(obj.salt,64),iv=fromBase64(obj.iv,64),payload=fromBase64(obj.payload,4_000_000);
 if(salt.length!==16||iv.length!==12||payload.length<17||payload.length>MAX_PLAINTEXT+16)throw Error("Invalid encryption parameters.");
 return {salt,iv,payload};
}
async function derive(passphrase:string,salt:Uint8Array,usage:KeyUsage[]):Promise<CryptoKey>{
 requirePassphrase(passphrase);
 const master=await crypto.subtle.importKey("raw",enc.encode(passphrase),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",salt:new Uint8Array(salt).buffer as ArrayBuffer,iterations:310000,hash:"SHA-256"},master,
  {name:"AES-GCM",length:256},false,usage);
}
function validateEntries(entries:unknown):Record<string,string>{
 if(typeof entries!=="object"||entries===null||Array.isArray(entries))throw Error("Unsupported backup entries.");
 const incoming=entries as Record<string,unknown>,keys=Object.keys(incoming);
 if(!keys.length||keys.length>8)throw Error("Unsupported number of records in this React backup.");
 if(keys.some(key=>!allowed.has(key)))throw Error("This backup contains unsupported records. Use the preserved original importer for unknown schemas.");
 const result:Record<string,string>={};
 for(const key of keys){result[key]=canonicalRecord(key,incoming[key]);}
 return result;
}
export function collectBackupEntries(storage:Pick<LocalStore,"getItem">,includePrayer=false):Record<string,string>{
 const found:Record<string,string>={};
 const keys=includePrayer?BACKUP_KEYS:[...LEGACY_KEYS,DAWAH_CONVERSATION_KEY];
 const baseline=new Map<string,string|null>();
 for(const key of keys){
  let state:{value:unknown;raw:string|null;blocked:boolean;notice?:string};
  if(key===DAWAH_CONVERSATION_KEY){
   let raw:string|null=null;
   try{raw=storage.getItem(key);state={value:parseDawahConversation(raw),raw,blocked:false};}
   catch{state={value:null,raw,blocked:true,notice:"Dawah conversation record is unreadable."};}
  }else{
   state=key===PRAYER_KEY?readLegacy(storage,key,blankPrayers):key==="zakaria_dawah_prep_v1"?readLegacy(storage,key,blankDawah):readLegacy(storage,key,blankStudy);
  }
  if(state.blocked)throw Error("A saved record is unreadable. Backup aborted without exposing partial data.");
  baseline.set(key,state.raw);
  if(state.raw!==null)found[key]=canonicalRecord(key,state.value);
 }
 // A second pass catches detectable changes while reading the snapshot. This is not a cross-tab atomic transaction.
 for(const key of keys){
  let current:string|null;try{current=storage.getItem(key)}catch{throw Error("A saved record is unreadable. Backup aborted without exposing partial data.")}
  if(current!==baseline.get(key))throw Error("Saved records changed during backup collection. Retry the export.");
 }
 if(Object.keys(found).length===0)throw Error("No supported selected local records to back up.");
 return found;
}
export async function encryptLocalBackup(entries:Record<string,string>,passphrase:string):Promise<string>{
 requirePassphrase(passphrase);
 const checked=validateEntries(Object.fromEntries(Object.entries(entries).map(([key,raw])=>[key,JSON.parse(raw)])));
 const plain=enc.encode(JSON.stringify({kind:"zakaria-ai-local-data",version:1,exportedAt:new Date().toISOString(),
  entries:Object.fromEntries(Object.entries(checked).map(([key,raw])=>[key,JSON.parse(raw)]))}));
 if(plain.byteLength>MAX_PLAINTEXT)throw Error("Backup exceeds plaintext limit.");
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await derive(passphrase,salt,["encrypt"]);
 const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:new Uint8Array(iv).buffer as ArrayBuffer,additionalData:AAD,tagLength:128},key,plain));
 const envelope:EncryptedEnvelope={
  kind:"zakaria-ai-local-encrypted-vault",version:1,cipher:"AES-256-GCM",kdf:"PBKDF2-SHA256",
  iterations:310000,salt:toBase64(salt),iv:toBase64(iv),payload:toBase64(ciphertext)
 };
 return JSON.stringify(envelope,null,2);
}
export async function decryptLocalBackup(text:string,passphrase:string):Promise<Record<string,string>>{
 const v=parseVault(text),key=await derive(passphrase,v.salt,["decrypt"]);
 let plain:ArrayBuffer;
 try{plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(v.iv).buffer as ArrayBuffer,additionalData:AAD,tagLength:128},key,new Uint8Array(v.payload).buffer as ArrayBuffer);}
 catch{throw Error("Wrong passphrase or modified backup; no records were changed.");}
 if(plain.byteLength>MAX_PLAINTEXT)throw Error("Decrypted backup too large.");
 let data:unknown;try{data=JSON.parse(dec.decode(plain));}catch{throw Error("Invalid encrypted backup contents.")}
 if(!data||typeof data!=="object"||Array.isArray(data))throw Error("Invalid backup contents.");
 const body=data as Record<string,unknown>;
 if(body.kind!=="zakaria-ai-local-data"||body.version!==1)throw Error("Unsupported RC9 backup document.");
 return validateEntries(body.entries);
}
export function previewMissing(entries:Record<string,string>,storage:Pick<LocalStore,"getItem">):PreviewRow[]{
 return Object.entries(entries).map(([key,raw])=>{
  const canonical=canonicalRecord(key,JSON.parse(raw));
  let original:string|null;
  try{original=storage.getItem(key)}catch{return {key,status:"blocked",original:null,canonical}};
  if(original===null)return {key,status:"missing",original,canonical};
  const max=key===PRAYER_KEY?2_000_000:key===DAWAH_CONVERSATION_KEY?12_000:key==="zakaria_dawah_prep_v1"?2048:1024;
  if(original.length>max)return {key,status:"blocked",original:null,canonical};
  try{return {key,status:canonicalRecord(key,JSON.parse(original))===canonical?"identical":"conflict",original,canonical};}
  catch{return {key,status:"blocked",original,canonical};}
 });
}
export function restoreOnlyMissing(preview:readonly PreviewRow[],store:LocalStore):{restored:number;skipped:number}{
 if(!preview.length)throw Error("No backup records were previewed.");
 if(preview.length>allowed.size||new Set(preview.map(row=>row.key)).size!==preview.length)throw Error("Duplicate or oversized preview; restore blocked.");
 for(const row of preview){
  if(!allowed.has(row.key)||canonicalRecord(row.key,JSON.parse(row.canonical))!==row.canonical)throw Error("Invalid preview; restore blocked.");
  if(!["missing","identical","conflict","blocked"].includes(row.status))throw Error("Invalid preview status; restore blocked.");
  if(row.status==="missing"&&row.original!==null)throw Error("Invalid missing record; restore blocked.");
  if(row.status==="blocked")continue; // Never read or write a row already flagged unreadable.
  if(store.getItem(row.key)!==row.original)throw Error("Saved records changed since preview. Unlock the backup again.");
 }
 const created:PreviewRow[]=[];
 try{
  for(const row of preview){
   if(row.status!=="missing")continue;
   if(store.getItem(row.key)!==null)throw Error("Another tab created a record during restore.");
   created.push(row); // Record the attempt before writing, in case storage mutates then throws.
   store.setItem(row.key,row.canonical);
   if(store.getItem(row.key)!==row.canonical)throw Error("Backup write could not be verified.");
  }
  // Verify all attempted writes again after the final operation. A concurrent change must not be reported as success.
  for(const row of created)if(store.getItem(row.key)!==row.canonical)throw Error("A restored record changed before verification.");
  return {restored:created.length,skipped:preview.length-created.length};
 }catch{
  let rolledBack=true;
  for(const row of created.reverse()){
   try{if(store.getItem(row.key)===row.canonical)store.removeItem(row.key);
       if(store.getItem(row.key)!==null)rolledBack=false;}catch{rolledBack=false;}
  }
  throw Error(rolledBack?"Restore failed; new records were rolled back.":"Restore failed and rollback is unverified. Preserve the encrypted backup.");
 }
}

/** User-triggered transfer receipt: no key names, student details, file bytes, ciphertext, passwords or user IDs. */
export type TransferReceipt={schema:"zakaria-ai-transfer-receipt-v1";action:"encrypted-export"|"missing-only-restore";
 recordedAt:string;recordCount:number;contentIncluded:false;credentialsIncluded:false;officialMasjidAuthorisation:false};
export function createTransferReceipt(action:TransferReceipt["action"],recordCount:number,now=new Date()):TransferReceipt{
 if(!["encrypted-export","missing-only-restore"].includes(action)||!Number.isInteger(recordCount)||recordCount<0||recordCount>8)throw Error("Invalid receipt count.");
 return {schema:"zakaria-ai-transfer-receipt-v1",action,recordedAt:now.toISOString(),recordCount,
 contentIncluded:false,credentialsIncluded:false,officialMasjidAuthorisation:false};
}
