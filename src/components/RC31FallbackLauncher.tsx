import {useEffect,useState,type ChangeEvent} from "react";
import {Link,useLocation} from "react-router-dom";
import {isRecognisedLegacyRoute} from "../features/rc32/route-registry";
/** Hash of exact RC31 standalone HTML verified against the original RC32 archive. */
export const ORIGINAL_RC31_SHA256="194c0bedd3c107cca885988126e8abf8b90d83c0029b1658c5c1aad9f0144b6a";
export const ORIGINAL_RC31_BYTES=1215744;
export async function isVerifiedRC31(file:{size:number;arrayBuffer():Promise<ArrayBuffer>}):Promise<boolean>{
 if(file.size!==ORIGINAL_RC31_BYTES || !globalThis.crypto?.subtle)return false;
 const bytes=await file.arrayBuffer();
 const digest=await crypto.subtle.digest("SHA-256",bytes);
 const hash=Array.from(new Uint8Array(digest)).map(v=>v.toString(16).padStart(2,"0")).join("");
 return hash===ORIGINAL_RC31_SHA256;
}
export function RC31FallbackLauncher(){
 const {search}=useLocation();
 const target=new URLSearchParams(search).get("route")??"home";
 const route=isRecognisedLegacyRoute(target)?target:"home";
 const [url,setUrl]=useState<string|null>(null),[status,setStatus]=useState("No file has been loaded or uploaded.");
 const [verified,setVerified]=useState(false);
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
 const choose=async(e:ChangeEvent<HTMLInputElement>)=>{
  if(url){URL.revokeObjectURL(url);setUrl(null)}
  setVerified(false);
  const file=e.target.files?.[0];if(!file)return;
  if(file.size!==ORIGINAL_RC31_BYTES){setStatus("File does not match preserved RC31 size. Nothing executed.");return;}
  try{
   if(!await isVerifiedRC31(file)){setStatus("RC31 signature mismatch. The file was not executed.");return;}
   const src=URL.createObjectURL(new Blob([file],{type:"text/html;charset=utf-8"}));
   setUrl(src+"#/tab/"+route);
   setVerified(true);
   setStatus("Exact RC31 archive verified. Its isolated iframe cannot read the React website's localStorage.");
  }catch{setStatus("Unable to verify the RC31 file. No code was executed.");}
 };
 return <section className="rc32-tool rc32-legacy-launcher" aria-labelledby="rc32-legacy-title">
  <p className="rc32-eyebrow">TEMPORARY LEGACY CONTINUITY · NO DATA SHARING</p>
  <h1 id="rc32-legacy-title">Open the preserved RC31 application</h1>
  <p>The original 24 RC31 routes are not yet consolidated into this React deployment. Select your existing <strong>Zakaria-AI-Cross-Device-RC31.html</strong> file. It is SHA-256 checked entirely on your device before running.</p>
  <p>This is a compatibility workaround, not native route migration. It deliberately blocks access to this website's localStorage and cloud accounts; legacy saves or some storage-dependent features may not work in the sandbox. Use the original standalone file outside this view when you need its own personal storage and encrypted-backup tools.</p>
  <label className="rc32-vertical-label">Preserved RC31 HTML file
   <input type="file" accept=".html,text/html" onChange={choose} aria-describedby="rc32-legacy-status"/>
  </label>
  <p id="rc32-legacy-status" role="status">{status}</p>
  {verified&&url&&<iframe className="rc32-legacy-frame" title={"Verified RC31 standalone route "+route}
     src={url} sandbox="allow-scripts allow-downloads" referrerPolicy="no-referrer"/>}
  <p><Link to="/">Back to native Home</Link> · <Link to="/backup">Native six-record encrypted backups</Link></p>
 </section>;
}
