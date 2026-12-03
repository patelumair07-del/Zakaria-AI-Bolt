/** Real Chromium interaction acceptance for the temporary family learning comparison worksheet. */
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
 const wait=(fn,n=160)=>new Promise(ok=>{let i=0;const t=setInterval(()=>{let v=false;try{v=!!fn()}catch{}if(v||++i>=n){clearInterval(t);ok(v)}},50)});
 const end=(s,d)=>{document.documentElement.dataset.familyPlannerBrowser=s;document.documentElement.dataset.familyPlannerDetails=d};
 const set=(el,value)=>{const proto=el instanceof HTMLSelectElement?HTMLSelectElement.prototype:el instanceof HTMLInputElement?HTMLInputElement.prototype:HTMLTextAreaElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}))};
 async function run(){
  const ready=await wait(()=>document.querySelector(".zd-family-planner"));
  if(!ready){end("fail","planner-not-mounted");return}
  const box=document.querySelector(".zd-family-planner"),selects=[...box.querySelectorAll("select")],areas=[...box.querySelectorAll(".zd-family-row textarea")],preview=box.querySelector("#zd-family-preview");
  if(selects.length!==2||areas.length!==12||!preview){end("fail","initial-controls");return}
  const storageReady=await wait(()=>window.localStorage.getItem("zakaria-a11y-preferences-v1")!==null&&window.localStorage.getItem("zakaria-ai-theme")!==null);\n  if(!storageReady){end("fail","app-storage-not-initialized");return}\n  const before=JSON.stringify(Object.fromEntries(["localStorage","sessionStorage"].map(k=>[k,Object.fromEntries(Object.keys(window[k]).sort().map(x=>[x,window[k].getItem(x)]))])));
  const left=areas[0],right=areas[1];
  set(left,"Confirmed entry age: 11–16");set(right,"Confirmed entry age: 5–11");
  if(!await wait(()=>preview.value.includes("Confirmed entry age: 11–16")&&preview.value.includes("Confirmed entry age: 5–11"))){end("fail","live-comparison-preview");return}
  set(box.querySelector('input[type="date"]'),"2026-12-03");
  if(!await wait(()=>preview.value.includes("Source checked on: 2026-12-03"))){end("fail","checked-date");return}
  // Replace clipboard with an observable in-page test double; the real button and handler still run.
  let copied="";
  Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async text=>{copied=text}}});
  box.querySelector("button:not(.zd-family-reset)").click();
  if(!await wait(()=>box.querySelector(".zd-family-status").textContent.includes("Comparison copied"))||!copied.includes("Confirmed entry age: 11–16")||!copied.includes("2026-12-03")){end("fail","copy-action");return}
  set(selects[0],"rida-girls");
  if(!await wait(()=>areas[0].value===""&&!preview.value.includes("Confirmed entry age: 11–16"))){end("fail","institution-change-clears-notes");return}
  set(areas[0],"New institution note");
  box.querySelector(".zd-family-reset").click();
  if(!await wait(()=>areas.every(a=>a.value==="")&&preview.value.includes("Not checked / not recorded")&&box.querySelector('input[type="date"]').value==="")){end("fail","clear-notes");return}
  const same=JSON.stringify(Object.fromEntries(["localStorage","sessionStorage"].map(k=>[k,Object.fromEntries(Object.keys(window[k]).sort().map(x=>[x,window[k].getItem(x)]))])));
  if(same!==before){end("fail","browser-storage-mutated");return}
  if(!box.querySelector('[aria-live="polite"]')||!box.querySelector(".zd-family-privacy").textContent.includes("cleared when you leave")){end("fail","privacy-or-live-status");return}
  set(selects[1],"rida-girls");
  if(!await wait(()=>box.querySelector(".zd-family-warning")&&box.querySelector("button:not(.zd-family-reset)").disabled)){end("fail","same-institution-guard");return}
  end("pass","mount;paired-inputs;live-preview;checked-date;copy;institution-change-clears;reset;empty-field-labels;storage-unchanged;privacy;duplicate-institution-guard");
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
 const profile=await mkdtemp(join(tmpdir(),"zakaria-family-")),env={...process.env};delete env.DBUS_SESSION_BUS_ADDRESS;
 try{
  const url="http://127.0.0.1:"+server.address().port+"/#/tab/updates";
  const result=await new Promise(done=>{const child=spawn(browser,["--headless=new","--enable-logging=stderr","--disable-gpu","--disable-dev-shm-usage","--no-sandbox","--disable-extensions","--disable-background-networking","--no-first-run","--no-default-browser-check","--window-size=390,844","--virtual-time-budget=16000","--user-data-dir="+profile,"--dump-dom",url],{stdio:["ignore","pipe","pipe"],env,detached:process.platform!=="win32"});
   let out="",err="",timed=false;const timeout=setTimeout(()=>{timed=true;try{if(process.platform!=="win32"&&child.pid)process.kill(-child.pid,"SIGKILL");else child.kill("SIGKILL")}catch{}},45000);
   child.stdout.on("data",c=>{if(out.length<2000000)out+=c});child.stderr.on("data",c=>{if(err.length<20000)err+=c});child.on("close",code=>{clearTimeout(timeout);done({code:timed?124:code,out,err})});
  });
  if(result.code!==0||!/data-family-planner-browser="pass"/.test(result.out)){const state=/data-family-planner-browser="([^"]+)"/.exec(result.out)?.[1]||"missing",detail=/data-family-planner-details="([^"]+)"/.exec(result.out)?.[1]||"missing";throw Error("Family planner Chromium failed: exit="+result.code+" state="+state+" detail="+detail+" harnessLoaded="+result.out.includes("data-family-planner-harness=\\\"loaded\\\"")+" htmlBytes="+result.out.length+" browserStderr="+result.err.slice(-2500))}
  console.log("PASS: real compiled React family learning worksheet input, preview, date, copy, reset and institution-change interactions.");
  console.log("PASS: duplicate institution guard, privacy/live status and unchanged browser storage.");
  console.log("LIMITS: guest-mode local browser test; clipboard is stubbed; no institutions contacted or facts verified.");
 }finally{server.close();await rm(profile,{recursive:true,force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=2});
