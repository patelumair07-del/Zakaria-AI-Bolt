// RC62: fixed staging-only cloud vault transport. No credentials, plaintext or storage retained.
const BASE="https://xuibdmkeuuildziobylk.supabase.co";
const TABLE="/rest/v1/zakaria_encrypted_vaults";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELDS=["kind","version","cipher","kdf","iterations","salt","iv","payload"];
const LIMIT=500000;
const canonicalBase64=s=>!s.endsWith("=")||(s.endsWith("==")?/[AQgw]==$/.test(s):/[AEIMQUYcgkosw048]=$/.test(s));
const exact=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(o,k));
export function validateCloudEnvelope(o){
 if(!exact(o,FIELDS)||o.kind!=="zakaria-ai-local-encrypted-vault"||o.version!==1||o.cipher!=="AES-256-GCM"||o.kdf!=="PBKDF2-SHA256"||o.iterations!==310000||typeof o.salt!=="string"||!/^[A-Za-z0-9+/]{22}==$/.test(o.salt)||typeof o.iv!=="string"||!/^[A-Za-z0-9+/]{16}$/.test(o.iv)||typeof o.payload!=="string"||o.payload.length<24||o.payload.length>LIMIT||o.payload.length%4||! /^[A-Za-z0-9+/]+={0,2}$/.test(o.payload))throw Error("Unsupported or oversized cloud backup envelope.");
 if(!canonicalBase64(o.salt)||!canonicalBase64(o.payload))throw Error("Noncanonical cloud backup encoding.");
 return Object.fromEntries(FIELDS.map(k=>[k,o[k]]));
}
export function validateVaultRows(value,userId){
 if(!UUID.test(userId)||!Array.isArray(value)||value.length>1)throw Error("Unexpected cloud backup response.");
 if(!value.length)return null;
 const row=value[0];if(!exact(row,["id","user_id","slot","envelope"])||typeof row.id!=="string"||!UUID.test(row.id)||row.user_id!==userId||row.slot!=="primary")throw Error("Unexpected cloud backup ownership.");
 return {id:row.id,user_id:row.user_id,slot:"primary",envelope:validateCloudEnvelope(row.envelope)};
}
export function createVaultClient(config,readJson,fetcher=globalThis.fetch){
 if(!config||config.base!==BASE||typeof config.key!=="string"||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.key)||typeof config.userId!=="string"||!UUID.test(config.userId)||typeof config.token!=="string"||config.token.length<12||config.token.length>4096||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(config.token)||typeof config.current!=="function")throw Error("Cloud backup session unavailable.");
 const check=signal=>{if(signal?.aborted||!config.current())throw Error("Cloud backup session changed. Recheck the account before retrying.")};
 const query="?select=id,user_id,slot,envelope&slot=eq.primary&user_id=eq."+encodeURIComponent(config.userId)+"&limit=2";
 async function request(method,signal,envelope){
  check(signal);const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,15000);
  signal?.addEventListener("abort",abort,{once:true});if(signal?.aborted)abort();
  try{
   const response=await fetcher(BASE+TABLE+(method==="POST"?"?select=id,user_id,slot,envelope":query),{method,headers:{apikey:config.key,Authorization:"Bearer "+config.token,"Content-Type":"application/json",...(method==="POST"?{Prefer:"return=representation"}:{})},...(method==="POST"?{body:JSON.stringify({user_id:config.userId,slot:"primary",envelope})}:{}),signal:controller.signal,cache:"no-store",redirect:"error",credentials:"omit"});
   if(!response.ok){try{void response.body?.cancel().catch(()=>{})}catch{}throw Error(method==="POST"&&response.status===409?"A backup already exists. Nothing replaced.":"Cloud backup request unsuccessful. Recheck before retrying.")}
   check(controller.signal);const data=await readJson(response,800000,controller.signal);check(controller.signal);
   return validateVaultRows(data,config.userId);
  }finally{clearTimeout(timer);signal?.removeEventListener("abort",abort)}
 }
 return {
  read:signal=>request("GET",signal),
  async create(envelope,signal){
   const checked=validateCloudEnvelope(envelope);check(signal);
   if(await request("GET",signal))throw Error("A backup already exists. Nothing replaced.");
   const row=await request("POST",signal,checked);
   if(!row||JSON.stringify(row.envelope)!==JSON.stringify(checked))throw Error("Cloud creation could not be verified. Recheck before retrying.");
   const confirmed=await request("GET",signal);
   if(!confirmed||confirmed.id!==row.id||JSON.stringify(confirmed.envelope)!==JSON.stringify(checked))throw Error("Cloud read-back could not be verified. Recheck before retrying.");
   return confirmed;
  }
 }
}
