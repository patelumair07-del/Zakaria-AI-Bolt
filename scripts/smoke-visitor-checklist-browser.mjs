/** Real Chromium acceptance for the temporary visitor preparation checklist. */
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { selectBrowserExecutable } from "./select-browser-executable.mjs";

const root=resolve(fileURLToPath(new URL("..",import.meta.url))),dist=join(root,"dist");
const harness=`<script>
(()=> {
 document.documentElement.dataset.visitorChecklistHarness="loaded";
 const wait=(fn,n=160)=>new Promise(ok=>{let i=0;const t=setInterval(()=>{let v=false;try{v=!!fn()}catch{}if(v||++i>=n){clearInterval(t);ok(v)}},50)});
 const end=(s,d)=>{document.documentElement.dataset.visitorChecklistBrowser=s;document.documentElement.dataset.visitorChecklistDetails=d};
 async function run(){
  const ready=await wait(()=>document.querySelector(".visitor-prep"));
  if(!ready){end("fail","checklist-not-mounted");return}
  const box=document.querySelector(".visitor-prep"),checks=[...box.querySelectorAll('input[type="checkbox"]')],progress=box.querySelector("progress"),status=box.querySelector('[role="status"]'),reset=box.querySelector("button");
  if(checks.length!==8||!progress||!status||!reset){end("fail","initial-controls");return}
  const storage=()=>{const out={};for(const area of ["localStorage","sessionStorage"]){out[area]={};for(let i=0;i<window[area].length;i++){const k=window[area].key(i);out[area][k]=window[area].getItem(k)}}return JSON.stringify(out)};
  const readyStorage=await wait(()=>window.localStorage.getItem("zakaria-a11y-preferences-v1")!==null&&window.localStorage.getItem("zakaria-ai-theme")!==null);
  if(!readyStorage){end("fail","app-storage-not-initialized");return}
  const before=storage();
  checks[0].click();
  if(!await wait(()=>progress.value===1&&status.textContent.includes("1 of 8")&&reset.disabled===false)){end("fail","first-check-progress");return}
  checks.slice(1).forEach(c=>c.click());
  if(!await wait(()=>progress.value===8&&status.textContent.includes("8 of 8")&&checks.every(c=>c.checked))){end("fail","complete-progress");return}
  reset.click();
  if(!await wait(()=>progress.value===0&&status.textContent.includes("0 of 8")&&checks.every(c=>!c.checked)&&reset.disabled)){end("fail","reset");return}
  if(storage()!==before){end("fail","browser-storage-mutated");return}
  if(!box.querySelector(".visitor-prep-note")?.textContent.includes("clears when you leave")||!box.querySelector("progress[aria-label]")){end("fail","privacy-or-progress-accessibility");return}
  end("pass","mount;eight-checks;progress-updates;all-complete;reset;disabled-reset;storage-unchanged;temporary-state;accessible-progress");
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
 const profile=await mkdtemp(join(tmpdir(),"zakaria-visitor-")),env={...process.env};delete env.DBUS_SESSION_BUS_ADDRESS;
 try{
  const url="http://127.0.0.1:"+server.address().port+"/#/tab/visitor";
  const result=await new Promise(done=>{const child=spawn(browser,["--headless=new","--disable-gpu","--disable-dev-shm-usage","--no-sandbox","--disable-extensions","--disable-background-networking","--no-first-run","--no-default-browser-check","--window-size=390,844","--virtual-time-budget=12000","--user-data-dir="+profile,"--dump-dom",url],{stdio:["ignore","pipe","pipe"],env,detached:process.platform!=="win32"});
   let out="",err="",timed=false;const timeout=setTimeout(()=>{timed=true;try{if(process.platform!=="win32"&&child.pid)process.kill(-child.pid,"SIGKILL");else child.kill("SIGKILL")}catch{}},45000);
   child.stdout.on("data",c=>{if(out.length<2000000)out+=c});child.stderr.on("data",c=>{if(err.length<20000)err+=c});child.on("close",code=>{clearTimeout(timeout);done({code:timed?124:code,out,err})});
  });
  if(result.code!==0||!/data-visitor-checklist-browser="pass"/.test(result.out)){const state=/data-visitor-checklist-browser="([^"]+)"/.exec(result.out)?.[1]||"missing",detail=/data-visitor-checklist-details="([^"]+)"/.exec(result.out)?.[1]||"missing";throw Error("Visitor checklist Chromium failed: exit="+result.code+" state="+state+" detail="+detail+" htmlBytes="+result.out.length+" browserStderr="+result.err.slice(-2000))}
  console.log("PASS: real compiled React visitor checklist eight checks, progress, completion and reset.");
  console.log("PASS: temporary page state, accessible progress and unchanged browser storage.");
  console.log("LIMITS: guest-mode local browser test; no current masjid arrangements or facilities are verified.");
 }finally{server.close();await rm(profile,{recursive:true,force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=2});
