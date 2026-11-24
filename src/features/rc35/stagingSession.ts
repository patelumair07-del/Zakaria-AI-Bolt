
import {configureAiSessionTokenSupplier} from "../../zakaria-ai/provider/live";
export type SessionStatus="signed-out"|"signed-in"|"expired";
type Session={token:string;expiresAt:number};
let active:Session|null=null,epoch=0;
let expiryTimer:ReturnType<typeof setTimeout>|null=null;
const listeners=new Set<()=>void>();
export function subscribeSession(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn)}}
function emit(){for(const fn of listeners)fn()}
export function sessionStatus():SessionStatus{return !active?"signed-out":active.expiresAt<=Date.now()+15000?"expired":"signed-in"}
export function stagingConfig(base:unknown,key:unknown,enabled:unknown){
 // Dedicated known staging project, publishable key only. Explicit build opt-in.
 if(enabled!=="true"||typeof base!=="string"||base.replace(/\/$/,"")!=="https://xuibdmkeuuildziobylk.supabase.co"||
 typeof key!=="string"||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return null;
 return {base:base.replace(/\/$/,""),key};
}
function config(){return stagingConfig(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY,import.meta.env.VITE_ZAKARIA_STAGING_AUTH)}
export function stagingAuthEnabled(){return !!config()}
async function call(path:string,body:unknown,token?:string){
 const c=config();if(!c)throw Error("Staging sign-in is not enabled in this build.");
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  const response=await fetch(c.base+"/auth/v1/"+path,{method:"POST",headers:{apikey:c.key,"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(body),signal:controller.signal,redirect:"error",cache:"no-store",credentials:"omit"});
  if(!response.ok)throw Error("Account request unsuccessful.");
  if(path.startsWith("logout"))return null;
  return await response.json();
 }catch{throw Error("Account request could not be completed. Check your details or staging configuration.")}
 finally{clearTimeout(timer)}
}
function validateCredentials(email:string,password:string){if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||password.length<12||password.length>256)throw Error("Enter a valid email and a password of 12–256 characters.")}
function clear(){if(expiryTimer!==null){clearTimeout(expiryTimer);expiryTimer=null;}epoch++;active=null;configureAiSessionTokenSupplier(null);emit()}
export async function signIn(email:string,password:string){
 validateCredentials(email,password);
 if(active)throw Error("Sign out before changing accounts.");
 const ticket=++epoch;
 const data=await call("token?grant_type=password",{email,password});
 if(ticket!==epoch)throw Error("Sign-in cancelled.");
 if(!data||typeof data.access_token!=="string"||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(data.access_token)||data.access_token.length>4096||
 data.user?.is_anonymous!==false||typeof data.user?.id!=="string"||!Number.isFinite(data.expires_in)||data.expires_in<=15||data.expires_in>86400)throw Error("No valid nonanonymous staging session was returned.");
 active={token:data.access_token,expiresAt:Date.now()+data.expires_in*1000};
 expiryTimer=setTimeout(()=>{configureAiSessionTokenSupplier(null);emit()},Math.max(0,data.expires_in*1000-15000));
 configureAiSessionTokenSupplier(async()=>sessionStatus()==="signed-in"&&import.meta.env.VITE_ZAKARIA_STAGING_LIVE_AI==="true"&&import.meta.env.VITE_ZAKARIA_AI_FUNCTION==="zakaria-ai-chat-staging"?active?.token??null:null);
 emit();
}
export async function register(email:string,password:string){
 validateCredentials(email,password);
 if(active)throw Error("Sign out before registering.");
 // Never accept an implicit session from signup; sign in separately after confirmation.
 await call("signup",{email,password});
}
export async function signOut(){
 const token=active?.token;clear();
 if(token)await call("logout?scope=local",{},token);
}
