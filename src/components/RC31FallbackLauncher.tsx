import {useEffect,useRef,useState,type ChangeEvent} from "react";
import {Link,useLocation} from "react-router-dom";
import {RC31_ROUTE_IDS,isRecognisedLegacyRoute} from "../features/rc32/route-registry";
/** Hash of exact RC31 standalone HTML verified against the original RC32 archive. */
export const ORIGINAL_RC31_SHA256="194c0bedd3c107cca885988126e8abf8b90d83c0029b1658c5c1aad9f0144b6a";
export const ORIGINAL_RC31_BYTES=1215744;
export async function isVerifiedRC31(file:{size:number;arrayBuffer():Promise<ArrayBuffer>}):Promise<boolean>{
 if(file.size!==ORIGINAL_RC31_BYTES || !globalThis.crypto?.subtle)return false;
 const bytes=await file.arrayBuffer();
 if(bytes.byteLength!==ORIGINAL_RC31_BYTES)return false;
 const digest=await crypto.subtle.digest("SHA-256",bytes);
 const hash=Array.from(new Uint8Array(digest)).map(v=>v.toString(16).padStart(2,"0")).join("");
 return hash===ORIGINAL_RC31_SHA256;
}
export function RC31FallbackLauncher({targetRoute}:{targetRoute?:string}={}){
 const {search}=useLocation();
 const target=targetRoute??new URLSearchParams(search).get("route")??"home";
 const route=isRecognisedLegacyRoute(target)?target:"home";
 const [url,setUrl]=useState<string|null>(null),[status,setStatus]=useState("No file has been loaded or uploaded.");
 const [verified,setVerified]=useState(false);
 const attempt=useRef(0);
 useEffect(()=>()=>{attempt.current++},[]);
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
 const choose=async(e:ChangeEvent<HTMLInputElement>)=>{
  const ticket=++attempt.current;
  setUrl(null);
  setVerified(false);
  const file=e.target.files?.[0];if(!file){setStatus("No file selected.");return;}
  if(file.size!==ORIGINAL_RC31_BYTES){setStatus("File does not match preserved RC31 size. Nothing executed.");return;}
  setStatus("Verifying selected file locally…");
  try{
   const valid=await isVerifiedRC31(file);
   if(ticket!==attempt.current)return;
   if(!valid){setStatus("RC31 signature mismatch. The file was not executed.");return;}
   const src=URL.createObjectURL(new Blob([file],{type:"text/html;charset=utf-8"}));
   setUrl(src);
   setVerified(true);
   setStatus("Exact RC31 archive verified. Its isolated iframe cannot read the React website's localStorage.");
  }catch{if(ticket===attempt.current)setStatus("Unable to verify the RC31 file. No code was executed.");}
 };
 return <section className="rc32-tool rc32-legacy-launcher" aria-labelledby="rc32-legacy-title">
  <p className="rc32-eyebrow">TEMPORARY LEGACY CONTINUITY · NO DATA SHARING</p>
  <h1 id="rc32-legacy-title">Open the preserved RC31 application</h1>
  <p>Requested original destination: <strong>{route}</strong>. Actual opening of this route requires the verified original file.</p>
  <p>The original 24 RC31 routes are not yet consolidated into this React deployment. Select your existing <strong>Zakaria-AI-Cross-Device-RC31.html</strong> file. It is SHA-256 checked entirely on your device before running.</p>
  <p>This is a compatibility workaround, not native route migration. It deliberately blocks access to this website's localStorage and cloud accounts; legacy saves or some storage-dependent features may not work in the sandbox. Use the original standalone file outside this view when you need its own personal storage and encrypted-backup tools.</p>
  <label className="rc32-vertical-label">Preserved RC31 HTML file
   <input type="file" accept=".html,text/html" onChange={choose} aria-describedby="rc32-legacy-status"/>
  </label>
  <p id="rc32-legacy-status" role="status">{status}</p>
  {verified&&url&&<iframe className="rc32-legacy-frame" title={"Verified RC31 standalone route "+route}
     src={url+"#/tab/"+route} sandbox="allow-scripts allow-downloads" referrerPolicy="no-referrer"/>}
  <details><summary>Choose another original destination (24 routes)</summary><nav aria-label="Original RC31 destinations"><ul>{RC31_ROUTE_IDS.map(id=><li key={id}><Link to={"/legacy-fallback?route="+id} aria-current={id===route?"page":undefined}>{id.replace(/-/g," ")}</Link></li>)}</ul></nav></details>
  <p><Link to="/">Back to native Home</Link> · <Link to="/backup">Native seven-key encrypted backup candidate</Link></p>
 </section>;
}
