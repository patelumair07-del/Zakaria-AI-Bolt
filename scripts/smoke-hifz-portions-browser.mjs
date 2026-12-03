/**
 * Real Chromium acceptance for private Hifz portion reminders in the compiled React app.
 * Guest-only local browser; no backend, provider, account or remote service is contacted.
 */
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { selectBrowserExecutable } from "./select-browser-executable.mjs";

const root=resolve(fileURLToPath(new URL("..",import.meta.url))),dist=join(root,"dist");
const harness=String.raw`<script>
(()=> {
 const wait=(fn,n=180)=>new Promise(ok=>{let i=0;const t=setInterval(()=>{let v=false;try{v=!!fn()}catch{}if(v||++i>=n){clearInterval(t);ok(v)}},50)});
 const end=(s,d)=>{document.documentElement.dataset.hifzBrowser=s;document.documentElement.dataset.hifzDetails=d};
 const set=(el,value)=>{const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;setter.call(el,value);el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}))};
 async function run(){
  const ready=await wait(()=>document.querySelector("#v158-hifz-sabaq")&&document.querySelector("#v158-hifz-sabqi")&&document.querySelector("#v158-hifz-manzil"));
  if(!ready){end("fail","hifz-fields-not-mounted");return}
  const hub=document.querySelector(".v150-student-hub");
  if(!hub||!hub.getBoundingClientRect().height){end("fail","study-hub-not-visible");return}
  const storage=()=>Object.fromEntries(["localStorage","sessionStorage"].map(name=>[name,Object.fromEntries(Object.keys(window[name]).sort().map(k=>[k,window[name].getItem(k)]))]));
  // Wait for the app shell to initialise its own default preferences before measuring feature-side storage mutations.
  const storageReady=await wait(()=>window.localStorage.getItem("zakaria-a11y-preferences-v1")!==null&&window.localStorage.getItem("zakaria-ai-theme")!==null);
  if(!storageReady){end("fail","app-storage-not-initialized");return}
  const before=JSON.stringify(storage());
  const ids=["v158-hifz-sabaq","v158-hifz-sabqi","v158-hifz-manzil"];
  const values=["Teacher-assigned new portion","Recent revision portion","Older revision portion"];
  ids.forEach((id,i)=>set(document.getElementById(id),values[i]));
  if(!ids.every((id,i)=>document.getElementById(id).value===values[i])){end("fail","portion-input");return}
  if(!ids.every(id=>document.getElementById(id).maxLength===90&&document.getElementById(id).autocomplete==="off")){end("fail","input-bounds");return}
  const trackButtons=[...hub.querySelectorAll(".v150-study-tracks button")];
  const alim=trackButtons.find(b=>b.querySelector("strong")?.textContent.trim()==="Alim / Alimiyyah");
  const hifz=trackButtons.find(b=>b.querySelector("strong")?.textContent.trim()==="Hifz");
  if(!alim||!hifz){end("fail","track-controls");return}
  alim.click();
  if(!await wait(()=>document.querySelector("#v150-study-reference")&&!document.querySelector("#v158-hifz-sabaq"))){end("fail","track-switch");return}
  hifz.click();
  if(!await wait(()=>ids.every((id,i)=>document.getElementById(id)?.value===values[i]))){end("fail","track-memory");return}
  const clear=[...hub.querySelectorAll("button")].find(b=>b.textContent.trim()==="Clear this session");
  if(!clear){end("fail","clear-action-missing");return}
  clear.click();
  if(!await wait(()=>ids.every(id=>document.getElementById(id)?.value===""))){end("fail","clear-session");return}
  if(JSON.stringify(storage())!==before){end("fail","browser-storage-mutated");return}
  const live=hub.querySelector(".v150-study-progress[role=status]");
  if(!live||!hub.querySelector(".v158-hifz-portions legend")){end("fail","semantics");return}
  // Exercise the real compiled self-review deck, including the "again" queue.
  const review=hub.querySelector('[aria-labelledby="v150-card-title"]');
  const reviewCount=review?.querySelector(".v151-review-count");
  if(!reviewCount||!reviewCount.textContent.includes("Card 1 of 5")){end("fail","five-card-review-deck");return}
  const revealAndChoose=async(decision)=>{
   const reveal=review.querySelector(".v150-card-reveal");
   if(!reveal){return false}
   reveal.click();
   if(!await wait(()=>review.querySelector('.v151-review-decisions button'))){return false}
   const choice=[...review.querySelectorAll(".v151-review-decisions button")].find(b=>b.textContent.trim()===decision);
   if(!choice)return false;
   choice.click();
   return true;
  };
  if(!await revealAndChoose("Needs more practice")){end("fail","review-first-card-again");return}
  if(!await wait(()=>review.querySelector(".v151-review-count")?.textContent.includes("Card 2 of 5"))){end("fail","review-unseen-card-priority");return}
  for(let i=0;i<4;i++){
   if(!await revealAndChoose("Comfortable for now")){end("fail","review-comfortable-card-"+(i+2));return}
   const expected=i===3?"Card 1 of 5":"Card "+(i+3)+" of 5";
   if(!await wait(()=>review.querySelector(".v151-review-count")?.textContent.includes(expected))){end("fail","review-next-"+(i+2));return}
  }
  if(!await revealAndChoose("Comfortable for now")){end("fail","review-retry-card");return}
  if(!await wait(()=>review.textContent.includes("Review complete for now.")&&review.textContent.includes("all 5 cards comfortable"))){end("fail","review-completion");return}
  if(JSON.stringify(storage())!==before){end("fail","review-mutated-browser-storage");return}
  end("pass","portion-fields;bounded-inputs;course-switch-memory;clear-session;five-card-review;again-queue;unseen-first;review-completion;storage-unchanged;visible-guest-page");
 }
 run().catch(e=>end("fail","harness:"+e.message));
})();
</script>`;
async function main(){
 if(!existsSync(join(dist,"index.html"))||!existsSync(join(dist,"assets")))throw Error("BLOCKED: compiled React dist/ required");
 const browser=selectBrowserExecutable();if(!browser)throw Error("BLOCKED: Chrome/Chromium unavailable");
 const index=readFileSync(join(dist,"index.html"),"utf8");if(!index.includes("</body>"))throw Error("Compiled index missing body close");
 const html=index.replace("</body>",harness+"</body>");
 const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".json":"application/json",".png":"image/png",".webmanifest":"application/manifest+json"};
 const server=createServer((req,res)=>{let p="/";try{p=decodeURIComponent(new URL(req.url||"/","http://127.0.0.1").pathname)}catch{res.writeHead(400).end();return}
  const target=resolve(dist,"."+p);if(target!==dist&&!target.startsWith(dist+"/")){res.writeHead(403).end();return}
  if(p==="/"||p==="/index.html"){res.writeHead(200,{"Content-Type":"text/html","Cache-Control":"no-store"}).end(html);return}
  try{res.writeHead(200,{"Content-Type":mime[extname(target)]||"application/octet-stream","Cache-Control":"no-store"}).end(readFileSync(target))}catch{res.writeHead(404).end("Not found")}
 });
 await new Promise((ok,bad)=>{server.once("error",bad);server.listen(0,"127.0.0.1",ok)});
 const profile=await mkdtemp(join(tmpdir(),"zakaria-hifz-")),env={...process.env};delete env.DBUS_SESSION_BUS_ADDRESS;
 try{
  const url="http://127.0.0.1:"+server.address().port+"/#/tab/learning-goals";
  const result=await new Promise(done=>{const child=spawn(browser,["--headless=new","--disable-gpu","--disable-dev-shm-usage","--no-sandbox","--disable-extensions","--disable-background-networking","--no-first-run","--no-default-browser-check","--window-size=390,844","--virtual-time-budget=18000","--user-data-dir="+profile,"--dump-dom",url],{stdio:["ignore","pipe","pipe"],env,detached:process.platform!=="win32"});
   let out="",err="",timed=false;const timeout=setTimeout(()=>{timed=true;try{if(process.platform!=="win32"&&child.pid)process.kill(-child.pid,"SIGKILL");else child.kill("SIGKILL")}catch{}},45000);
   child.stdout.on("data",c=>{if(out.length<2000000)out+=c});child.stderr.on("data",c=>{if(err.length<20000)err+=c});child.on("close",code=>{clearTimeout(timeout);done({code:timed?124:code,out,err})});
  });
  if(result.code!==0||!/data-hifz-browser="pass"/.test(result.out)){const state=/data-hifz-browser="([^"]+)"/.exec(result.out)?.[1]||"missing",detail=/data-hifz-details="([^"]+)"/.exec(result.out)?.[1]||"missing";throw Error("Hifz Chromium failed: exit="+result.code+" state="+state+" detail="+detail+" htmlBytes="+result.out.length)}
  console.log("PASS: compiled React Hifz Sabaq, Sabqi and Manzil reminder fields.");
  console.log("PASS: bounded inputs, per-course session memory, explicit clear and unchanged browser storage.");
  console.log("LIMITS: guest-mode local browser test; no backend/provider/account or recitation evaluation.");
 }finally{server.close();await rm(profile,{recursive:true,force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=2});
