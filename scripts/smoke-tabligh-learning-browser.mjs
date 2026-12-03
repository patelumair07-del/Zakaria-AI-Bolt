/** Real Chromium acceptance for the source-linked Tabligh learning path. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { selectBrowserExecutable } from "./select-browser-executable.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dist = join(root, "dist");
const harness = `<script>
(() => {
 const wait=(fn,n=180)=>new Promise(resolve=>{let i=0;const t=setInterval(()=>{let v=false;try{v=!!fn()}catch{}if(v||++i>=n){clearInterval(t);resolve(v)}},50)});
 const finish=(state,details)=>{document.documentElement.dataset.tablighBrowser=state;document.documentElement.dataset.tablighDetails=details};
 async function run(){
  if(!await wait(()=>document.querySelector(".v169-tabligh-path")?.querySelectorAll(".v169-tabligh-tabs button").length===2)){finish("fail","path-or-tabs-not-mounted");return}
  const path=document.querySelector(".v169-tabligh-path");
  const tabs=[...path.querySelectorAll(".v169-tabligh-tabs button")];
  const article=()=>path.querySelector(".v169-tabligh-topic");
  const heading=()=>article()?.querySelector("h3")?.textContent.trim()||"";
  const next=()=>[...path.querySelectorAll(".v169-tabligh-controls button")].find(b=>b.textContent.trim()==="Next topic");
  const previous=()=>[...path.querySelectorAll(".v169-tabligh-controls button")].find(b=>b.textContent.trim()==="Previous topic");
  if(!tabs[0].getAttribute("aria-pressed")||tabs[1].getAttribute("aria-pressed")!=="false"||!heading().includes("Imaan")){finish("fail","six-points-initial-state");return}
  const overview=path.querySelector(".v169-tabligh-overview");
  if(!overview||!overview.querySelector("summary")){finish("fail","overview-disclosure-missing");return}
  overview.querySelector("summary").click();
  if(!overview.textContent.includes("not a replacement for the Qur'an and Sunnah")||!overview.querySelector("a[href^='https://']")){finish("fail","six-points-scope-or-source");return}
  next().click();
  if(!await wait(()=>heading().includes("Salah"))){finish("fail","six-points-next");return}
  previous().click();
  if(!await wait(()=>heading().includes("Imaan"))){finish("fail","six-points-previous");return}
  tabs[1].click();
  if(!await wait(()=>tabs[1].getAttribute("aria-pressed")==="true"&&heading().includes("monthly three-day jamaat"))){finish("fail","five-amaals-switch-or-first-topic");return}
  next().click();
  if(!await wait(()=>heading().includes("weekly Umumi Gasht"))){finish("fail","five-amaals-next");return}
  const content=article().textContent;
  if(!content.includes("not a universal legal obligation")||!article().querySelector("a[href^='https://']")){finish("fail","amaal-guardrail-or-source");return}
  const prepare=[...path.querySelectorAll("button")].find(button=>button.textContent.includes("Prepare a study question in Ask Zakaria AI"));
  if(!prepare){finish("fail","prepare-study-action-missing");return}
  prepare.click();
  if(!await wait(()=>location.hash==="#/tab/chat"&&document.querySelector("#chat-input")?.value.includes("weekly Umumi Gasht"))){finish("fail","study-prompt-not-prepared");return}
  const studyMode=document.querySelector(".deen-mode-option[aria-pressed='true']");
  const historyOptIn=document.querySelector("#chat-history-opt-in");
  if(!studyMode?.textContent.includes("Study together")||historyOptIn?.checked||document.querySelectorAll(".chat-messages .msg").length!==0){finish("fail","study-mode-history-or-no-auto-send");return}
  if(!previous()||previous().disabled||!next()){finish("fail","navigation-controls");return}
  if(!path.querySelector(".v169-tabligh-boundary")?.textContent.includes("not qualified scholarly review")){finish("fail","scholarly-review-boundary");return}
  const endButtons=[...path.querySelectorAll(".v169-tabligh-tabs button")];
  if(endButtons.some(b=>!b.getAttribute("aria-label")&&!b.textContent.trim())){finish("fail","tab-accessibility");return}
  finish("pass","mount;six-points-order;overview-disclosure;source-link;next;previous;five-amaals-switch;amaal-scope;prepare-study-prompt;study-mode;no-auto-send");
 }
 run().catch(error=>finish("fail","harness:"+error.message));
})();
</script>`;
async function main(){
 if(!existsSync(join(dist,"index.html"))||!existsSync(join(dist,"assets")))throw new Error("BLOCKED: compiled React dist/ required");
 const browser=selectBrowserExecutable();if(!browser)throw new Error("BLOCKED: Chrome/Chromium unavailable");
 const index=readFileSync(join(dist,"index.html"),"utf8");if(!index.includes("</body>"))throw new Error("Compiled index missing body close");
 const html=index.replace("</body>",harness+"</body>");
 const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".json":"application/json",".png":"image/png",".ico":"image/x-icon",".webmanifest":"application/manifest+json"};
 const server=createServer((req,res)=>{
  let pathname="/";try{pathname=decodeURIComponent(new URL(req.url||"/","http://127.0.0.1").pathname)}catch{res.writeHead(400).end();return}
  const target=resolve(dist,"."+pathname);
  if(target!==dist&&!target.startsWith(dist+"/")){res.writeHead(403).end();return}
  if(pathname==="/"||pathname==="/index.html"){res.writeHead(200,{"Content-Type":"text/html","Cache-Control":"no-store"}).end(html);return}
  try{res.writeHead(200,{"Content-Type":mime[extname(target)]||"application/octet-stream","Cache-Control":"no-store"}).end(readFileSync(target))}catch{res.writeHead(404).end("Not found")}
 });
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});
 const profile=await mkdtemp(join(tmpdir(),"zakaria-tabligh-"));
 const env={...process.env};delete env.DBUS_SESSION_BUS_ADDRESS;
 try{
  const url="http://127.0.0.1:"+server.address().port+"/#/tab/explore";
  const output=await new Promise((resolve,reject)=>{
   const child=spawn(browser,["--headless=new","--disable-gpu","--disable-dev-shm-usage","--no-sandbox","--disable-extensions","--disable-background-networking","--no-first-run","--no-default-browser-check","--window-size=390,844","--virtual-time-budget=14000","--user-data-dir="+profile,"--dump-dom",url],{stdio:["ignore","pipe","pipe"],env});
   let stdout="",stderr="";const timeout=setTimeout(()=>{child.kill("SIGKILL");reject(new Error("Chromium timed out"));},30000);
   child.stdout.on("data",chunk=>stdout+=chunk);child.stderr.on("data",chunk=>stderr+=chunk);
   child.once("error",error=>{clearTimeout(timeout);reject(error)});
   child.once("close",code=>{clearTimeout(timeout);if(code!==0)reject(new Error("Chromium exited "+code+": "+stderr.slice(-1500)));else resolve(stdout)});
  });
  const match=output.match(/data-tabligh-browser="([^"]+)"[^>]*data-tabligh-details="([^"]*)"/);
  assert.ok(match,"Browser harness did not return its result");
  assert.equal(match[1],"pass",match[2]);
  console.log("PASS Tabligh learning path Chromium acceptance: "+match[2]);
 }finally{
  await new Promise(resolve=>server.close(resolve));
  await rm(profile,{recursive:true,force:true});
 }
}
main().catch(error=>{console.error(error);process.exitCode=1});
