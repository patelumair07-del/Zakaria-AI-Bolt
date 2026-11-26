
import {useState,useSyncExternalStore,type FormEvent} from "react";
import {Link} from "react-router-dom";
import {RC60PrivacyControls} from "./RC60PrivacyControls";
import {sessionStatus,subscribeSession,stagingAuthEnabled,signIn,signOut,register} from "../features/rc35/stagingSession";
export function RC35Account(){
 const status=useSyncExternalStore(subscribeSession,sessionStatus,()=>"signed-out" as const);
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const enabled=stagingAuthEnabled();
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy||!enabled)return;
  setBusy(true);setNotice("");
  try{await signIn(email.trim(),password);setNotice("Signed in to staging for this tab. No local records were uploaded.")}
  catch(error){setNotice(error instanceof Error?error.message:"Sign-in failed.")}
  finally{setPassword("");setBusy(false)}
 }
 async function signup(){
  if(busy||!enabled||!window.confirm("Create a disposable staging account and request email confirmation? Do not use student data."))return;
  setBusy(true);setNotice("");
  try{await register(email.trim(),password);setNotice("Registration request completed. Check your email for confirmation if required, then sign in separately.")}
  catch(error){setNotice(error instanceof Error?error.message:"Registration failed.")}
  finally{setPassword("");setBusy(false)}
 }
 async function logout(){
  setBusy(true);setNotice("");
  try{await signOut();setNotice("Signed out of this tab. Local study records were not deleted.")}
  catch{setNotice("Local session cleared. Server logout could not be confirmed; the access token may remain valid until expiry.")}
  finally{setPassword("");setEmail("");setBusy(false)}
 }
 return <section className="rc32-tool rc32-editor">
  <p className="rc32-eyebrow">STAGING ONLY · NO AUTOMATIC SYNC</p><h1>Account</h1>
  <p>Authentication is for disposable staging testing only. Live AI remains off unless the staging function and a separate explicit live-AI build flag are configured; provider usage may incur cost. Local learning and Dawah records remain shared on this browser origin, not linked to an account. Do not enter real student information. Sessions are kept in memory and lost on reload; no automatic renewal.</p>
  {!enabled?<p role="status">Staging account access is disabled in this build.</p>:status==="signed-out"?<form onSubmit={submit} className="rc32-check-grid">
   <label>Email <input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required maxLength={254}/></label>
   <label>Password <input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required minLength={12} maxLength={256}/></label>
   <div className="rc32-editor-controls"><button disabled={busy} type="submit">Sign in to staging</button><button disabled={busy} type="button" onClick={signup}>Register test account</button></div>
  </form>:<><p role="status">Session: {status==="expired"?"expired; sign out and sign in again":"signed in to staging"}</p><button type="button" disabled={busy} onClick={logout}>Sign out</button></>}
  <p role="status">{notice}</p><RC60PrivacyControls/><p><Link to="/ask">Ask Zakaria AI</Link> · <Link to="/legacy-fallback?route=account">Original account fallback</Link> · <Link to="/">Home</Link></p>
 </section>
}
