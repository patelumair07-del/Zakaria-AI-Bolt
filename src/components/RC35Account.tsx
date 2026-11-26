
import {useEffect,useRef,useState,useSyncExternalStore,type FormEvent} from "react";
import {Link} from "react-router-dom";
import {RC60PrivacyControls} from "./RC60PrivacyControls";
import {RC62CloudVault} from "./RC62CloudVault";
import {sessionStatus,subscribeSession,stagingAuthEnabled,signIn,signOut,register,cancelPendingAccountRequest} from "../features/rc35/stagingSession";
export function RC35Account(){
 const status=useSyncExternalStore(subscribeSession,sessionStatus,()=>"signed-out" as const);
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const enabled=stagingAuthEnabled();
 const request=useRef(0),mounted=useRef(false),running=useRef(false),cancellable=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;request.current++;cancelPendingAccountRequest()}},[]);
 const current=(id:number)=>mounted.current&&request.current===id;
 function cancel(){if(!cancellable.current)return;request.current++;running.current=false;cancellable.current=false;cancelPendingAccountRequest();setPassword("");setBusy(false);setNotice("Local request cancelled. A previously submitted registration may still complete on the server.")}
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(running.current||!enabled)return;
  const id=++request.current;running.current=true;cancellable.current=true;setBusy(true);setNotice("");
  try{await signIn(email.trim(),password);if(current(id))setNotice("Signed in to staging for this tab. No local records were uploaded.")}
  catch(error){if(current(id))setNotice(error instanceof Error?error.message:"Sign-in failed.")}
  finally{if(current(id)){running.current=false;cancellable.current=false;setPassword("");setBusy(false)}}
 }
 async function signup(){
  if(running.current||!enabled||!window.confirm("Create a disposable staging account and request email confirmation? Do not use student data."))return;
  const id=++request.current;running.current=true;cancellable.current=true;setBusy(true);setNotice("");
  try{await register(email.trim(),password);if(current(id))setNotice("Registration request completed. Check your email for confirmation if required, then sign in separately.")}
  catch(error){if(current(id))setNotice(error instanceof Error?error.message:"Registration failed.")}
  finally{if(current(id)){running.current=false;cancellable.current=false;setPassword("");setBusy(false)}}
 }
 async function logout(){
  if(running.current)return;const id=++request.current;running.current=true;cancellable.current=false;setBusy(true);setNotice("");
  try{await signOut();if(current(id))setNotice("Signed out of this tab. Local study records were not deleted.")}
  catch{if(current(id))setNotice("Local session cleared. Server logout could not be confirmed; the access token may remain valid until expiry.")}
  finally{if(current(id)){running.current=false;cancellable.current=false;setPassword("");setEmail("");setBusy(false)}}
 }
 return <section className="rc32-tool rc32-editor">
  <p className="rc32-eyebrow">STAGING ONLY · NO AUTOMATIC SYNC</p><h1>Account</h1>
  <p>Authentication is for disposable staging testing only. Live AI remains off unless the staging function and a separate explicit live-AI build flag are configured; provider usage may incur cost. Local learning and Dawah records remain shared on this browser origin, not linked to an account. Do not enter real student information. Sessions are kept in memory and lost on reload; no automatic renewal.</p>
  {!enabled?<p role="status">Staging account access is disabled in this build.</p>:status==="signed-out"?<form onSubmit={submit} className="rc32-check-grid">
   <label>Email <input type="email" disabled={busy} value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required maxLength={254}/></label>
   <label>Password <input type="password" disabled={busy} value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required minLength={12} maxLength={256}/></label>
   <div className="rc32-editor-controls"><button disabled={busy} type="submit">Sign in to staging</button><button disabled={busy} type="button" onClick={signup}>Register test account</button>{busy&&cancellable.current&&<button type="button" onClick={cancel}>Cancel pending account request</button>}</div>
  </form>:<><p role="status">Session: {status==="expired"?"expired; sign out and sign in again":"signed in to staging"}</p><button type="button" disabled={busy} onClick={logout}>Sign out</button></>}
  <p role="status">{notice}</p><RC62CloudVault/><RC60PrivacyControls/><p><Link to="/ask">Ask Zakaria AI</Link> · <Link to="/legacy-fallback?route=account">Original account fallback</Link> · <Link to="/">Home</Link></p>
 </section>
}
