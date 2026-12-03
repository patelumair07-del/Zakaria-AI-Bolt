/**
 * Real Chromium acceptance for the compiled React private study focus timer.
 * No backend, provider, account or notification service is contacted.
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
 const end=(s,d)=>{document.documentElement.dataset.focusTimerBrowser=s;document.documentElement.dataset.focusTimerDetails=d};
 async function run(){
  const ready=await wait(()=>document.querySelector(".zd-focus [role=timer]"));
  if(!ready){end("fail","timer-not-mounted");return}
  const box=document.querySelector(".zd-focus"),clock=box.querySelector("[role=timer]"),status=box.querySelector("[role=status]");
  const buttons=()=>[...box.querySelectorAll("button")],find=t=>buttons().find(b=>b.textContent.trim()===t);
  const choose=n=>find(n+" minutes"),storageState=()=>Object.fromEntries(["localStorage","sessionStorage"].map(name=>[name,Object.fromEntries(Object.keys(window[name]).sort().map(k=>[k,window[name].getItem(k)]))]));
  // Wait for the app shell to initialise its own default preferences before measuring feature-side storage mutations.\n  const storageReady=await wait(()=>window.localStorage.getItem("zakaria-a11y-preferences-v1")!==null&&window.localStorage.getItem("zakaria-ai-theme")!==null);\n  if(!storageReady){end("fail","app-storage-not-initialized");return}\n  const before=JSON.stringify(storageState());
  if(clock.textContent.trim()!=="10:00"||!box.textContent.includes("OPTIONAL")||!box.textContent.includes("NO STREAKS")){end("fail","initial-state");return}
  if(!choose(10)||!choose(15)||!choose(25)){end("fail","duration-options");return}
  choose(10).click();
  if(!await wait(()=>clock.textContent.trim()==="10:00"&&choose(10).getAttribute("aria-pressed")==="true")){end("fail","duration-selection");return}
  choose(5).click();find("Start focus").click();
  if(!await wait(()=>find("Pause")&&status.textContent.includes("Focus running"))){end("fail","start");return}
  if(!await wait(()=>clock.textContent.trim()!=="05:00",100)){end("fail","countdown");return}
  find("Pause").click();
  if(!await wait(()=>find("Resume")&&status.textContent.includes("Paused"))){end("fail","pause");return}
  const paused=clock.textContent.trim();await new Promise(r=>setTimeout(r,1100));
  if(clock.textContent.trim()!==paused){end("fail","paused-clock-advanced");return}
  find("Resume").click();
  if(!await wait(()=>find("Pause")&&status.textContent.includes("Focus running"))){end("fail","resume");return}
  Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"));
  if(!await wait(()=>find("Resume")&&status.textContent.includes("Paused"))){end("fail","hidden-tab-pause");return}
  Object.defineProperty(document,"hidden",{configurable:true,value:false});find("Reset").click();
  if(!await wait(()=>clock.textContent.trim()==="05:00"&&status.textContent.includes("Ready when you are"))){end("fail","reset");return}
  const bar=box.querySelector("[role=progressbar]");
  const after=JSON.stringify(storageState());
  if(after!==before){const b=JSON.parse(before),a=JSON.parse(after),changed=[];for(const area of ["localStorage","sessionStorage"]){for(const key of new Set([...Object.keys(b[area]),...Object.keys(a[area])]))if(b[area][key]!==a[area][key])changed.push(area+":"+key)}end("fail","storage-mutated:"+changed.join(","));return}
  if(!bar||bar.getAttribute("aria-valuemin")!=="0"||bar.getAttribute("aria-valuemax")!=="100"||clock.getAttribute("aria-live")!=="off"||!status){end("fail","accessibility-semantics");return}
  end("pass","duration;countdown;pause;resume;hidden-tab-pause;reset;storage-unchanged;accessibility");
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
 const profile=await mkdtemp(join(tmpdir(),"zakaria-focus-")),env={...process.env};delete env.DBUS_SESSION_BUS_ADDRESS;
 try{
  const url="http://127.0.0.1:"+server.address().port+"/#/tab/learning-goals";
  const result=await new Promise(done=>{const child=spawn(browser,["--headless=new","--disable-gpu","--disable-dev-shm-usage","--no-sandbox","--disable-extensions","--disable-background-networking","--no-first-run","--no-default-browser-check","--window-size=390,844","--virtual-time-budget=18000","--user-data-dir="+profile,"--dump-dom",url],{stdio:["ignore","pipe","pipe"],env,detached:process.platform!=="win32"});
   let out="",err="",timed=false;const timeout=setTimeout(()=>{timed=true;try{if(process.platform!=="win32"&&child.pid)process.kill(-child.pid,"SIGKILL");else child.kill("SIGKILL")}catch{}},45000);
   child.stdout.on("data",c=>{if(out.length<2000000)out+=c});child.stderr.on("data",c=>{if(err.length<20000)err+=c});child.on("close",code=>{clearTimeout(timeout);done({code:timed?124:code,out,err})});
  });
  if(result.code!==0||!/data-focus-timer-browser="pass"/.test(result.out)){const state=/data-focus-timer-browser="([^"]+)"/.exec(result.out)?.[1]||"missing",detail=/data-focus-timer-details="([^"]+)"/.exec(result.out)?.[1]||"missing";throw Error("Focus timer Chromium failed: exit="+result.code+" state="+state+" detail="+detail+" htmlBytes="+result.out.length)}
  console.log("PASS: compiled React focus timer duration selection, countdown, pause, resume and reset.");
  console.log("PASS: hidden-tab pause, unchanged browser storage and accessibility semantics.");
  console.log("LIMITS: guest-mode local browser test; no backend/provider/account/notifications.");
 }finally{server.close();await rm(profile,{recursive:true,force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=2});
