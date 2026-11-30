
import {configureAiSessionTokenSupplier} from "../../zakaria-ai/provider/live";
import {readBoundedJson} from "../../zakaria-ai/provider/boundedJson";
import {parseStagingSession} from "../rc49/authSession.mjs";
import {createAttemptGate} from "../rc61/attemptGate.mjs";
import {createVaultClient,type CloudRow} from "../rc62/cloudVault.mjs";
import {parseVault,type EncryptedEnvelope} from "../rc32/vaultBackup";
import {fetchReviewSnapshot,type Snapshot} from "../rc63/timetableReview.mjs";
export type SessionStatus="signed-out"|"signed-in"|"expired";
type Session={token:string;expiresAt:number;userId:string};
let active:Session|null=null,epoch=0;
const attempts=createAttemptGate();
let expiryTimer:ReturnType<typeof setTimeout>|null=null;
const listeners=new Set<()=>void>();
export function subscribeSession(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn)}}
function emit(){for(const fn of [...listeners]){try{fn()}catch{/* A failed observer must not interrupt session invalidation. */}}}
export function sessionStatus():SessionStatus{return !active?"signed-out":active.expiresAt<=Date.now()+15000?"expired":"signed-in"}
export function stagingConfig(base:unknown,key:unknown,enabled:unknown){
 // Dedicated known staging project, publishable key only. Explicit build opt-in.
 if(enabled!=="true"||typeof base!=="string"||base.replace(/\/$/,"")!=="https://xuibdmkeuuildziobylk.supabase.co"||
 typeof key!=="string"||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return null;
 return {base:base.replace(/\/$/,""),key};
}
function config(){return stagingConfig(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY,import.meta.env.VITE_ZAKARIA_STAGING_AUTH)}
export function stagingAuthEnabled(){return !!config()}
export function stagingLiveAiAvailable(){return stagingAuthEnabled()&&sessionStatus()==="signed-in"&&import.meta.env.VITE_ZAKARIA_STAGING_LIVE_AI==="true"&&import.meta.env.VITE_ZAKARIA_AI_FUNCTION==="zakaria-ai-chat-staging"}
async function call(path:string,body:unknown,token?:string,external?:AbortSignal){
 const c=config();if(!c)throw Error("Staging sign-in is not enabled in this build.");
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 const abort=()=>controller.abort();
 if(external?.aborted)abort();else external?.addEventListener("abort",abort,{once:true});
 try{
  const response=await fetch(c.base+"/auth/v1/"+path,{method:"POST",headers:{apikey:c.key,"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(body),signal:controller.signal,redirect:"error",cache:"no-store",credentials:"omit"});
  if(!response.ok||path.startsWith("logout")){try{void response.body?.cancel().catch(()=>{})}catch{}if(!response.ok)throw Error("Account request unsuccessful.");return null;}
  return await readBoundedJson(response,96000,controller.signal);
 }catch{throw Error("Account request could not be completed. Check your details or staging configuration.")}
 finally{clearTimeout(timer);external?.removeEventListener("abort",abort)}
}
function validateCredentials(email:string,password:string){if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||password.length<12||password.length>256)throw Error("Enter a valid email and a password of 12–256 characters.")}
function clear(){if(expiryTimer!==null){clearTimeout(expiryTimer);expiryTimer=null;}epoch++;attempts.cancel();active=null;configureAiSessionTokenSupplier(null);emit()}
export async function signIn(email:string,password:string){
 validateCredentials(email,password);
 if(active)throw Error("Sign out before changing accounts.");
 const attempt=attempts.begin(),ticket=++epoch;
 try{
  const data=await call("token?grant_type=password",{email,password},undefined,attempt.controller.signal);
  if(ticket!==epoch||!attempts.valid(attempt))throw Error("Sign-in cancelled.");
  const parsed=parseStagingSession(data);
  const session={token:parsed.token,expiresAt:Date.now()+parsed.expiresIn*1000,userId:stagingUserId(data)};
  active=session;
  expiryTimer=setTimeout(()=>{if(active!==session)return;configureAiSessionTokenSupplier(null);emit()},Math.max(0,parsed.expiresIn*1000-15000));
  configureAiSessionTokenSupplier(async()=>active===session&&sessionStatus()==="signed-in"&&import.meta.env.VITE_ZAKARIA_STAGING_LIVE_AI==="true"&&import.meta.env.VITE_ZAKARIA_AI_FUNCTION==="zakaria-ai-chat-staging"?session.token:null);
  emit();
 }finally{attempts.finish(attempt)}
}
export async function register(email:string,password:string){
 validateCredentials(email,password);
 if(active)throw Error("Sign out before registering.");
 const attempt=attempts.begin();
 try{
  // Registration is not reversible; cancellation only discards the local result.
  await call("signup",{email,password},undefined,attempt.controller.signal);
  if(!attempts.valid(attempt))throw Error("Registration response discarded.");
 }finally{attempts.finish(attempt)}
}
export function cancelPendingAccountRequest(){attempts.cancel()}

export async function signOut(){
 const token=active?.token;clear();
 if(token)await call("logout?scope=local",{},token);
}

function stagingUserId(data:unknown):string{const parsed=data as {user:{id:string}};return parsed.user.id}
export function stagingVaultEnabled(){return stagingAuthEnabled()&&import.meta.env.VITE_ZAKARIA_STAGING_VAULT==="true"}
function vaultClient(){
 const c=config(),s=active;
 if(!c||!s||!stagingVaultEnabled()||sessionStatus()!=="signed-in")throw Error("Staging cloud backup is disabled or sign-in required.");
 return createVaultClient({...c,userId:s.userId,token:s.token,current:()=>active===s&&sessionStatus()==="signed-in"&&stagingVaultEnabled()},readBoundedJson);
}
export async function readStagingVault(signal:AbortSignal):Promise<CloudRow|null>{
 const row=await vaultClient().read(signal);if(row)parseVault(JSON.stringify(row.envelope));return row;
}
export async function createStagingVault(envelope:EncryptedEnvelope,signal:AbortSignal):Promise<CloudRow>{
 parseVault(JSON.stringify(envelope));return vaultClient().create(envelope,signal);
}

export function stagingTimetableEnabled(){return stagingAuthEnabled()&&import.meta.env.VITE_ZAKARIA_STAGING_TIMETABLE==="true"}
export async function readStagingTimetable(signal:AbortSignal):Promise<Snapshot>{
 const c=config(),s=active;
 if(!c||!s||!stagingTimetableEnabled()||sessionStatus()!=="signed-in")throw Error("Staging timetable review is disabled or sign-in required.");
 return fetchReviewSnapshot({...c,token:s.token,current:()=>active===s&&sessionStatus()==="signed-in"&&stagingTimetableEnabled()},readBoundedJson,signal);
}
