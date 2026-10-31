/** Actual Chromium navigation and mobile-interaction check for the STANDALONE preview.
 * This injects preview HTML into a local about:blank Chromium tab because sandbox policy blocks local HTTP navigation. It is NOT a React/Vite build check.
 */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const previewFile=join(root,'preview-seven-main-pages.html');
const labels=[['daily-deen','Daily reflection'],['journey','Your journey'],['chat','Ask Zakaria AI'],['explore','Explore'],['how-it-works','How it works'],['updates','Community'],['start-here','Start here']];
function findBrowser(){
  for (const bin of [process.env.ZAKARIA_TEST_BROWSER,'chromium','chromium-browser','google-chrome','google-chrome-stable']) {
    if(!bin)continue;
    const r=spawnSync(bin,['--version'],{timeout:3000,encoding:'utf8'});
    if(r.status===0)return bin;
  }
  throw Error('BLOCKED: Chromium/Chrome unavailable; actual preview-browser interaction test not performed.');
}
async function getJson(url){const response=await fetch(url);if(!response.ok)throw Error('CDP endpoint unavailable '+response.status);return response.json();}
async function run(){
 const browserBin=findBrowser();
 const data=await readFile(previewFile);
 const url='about:blank';
 const profile=await mkdtemp(join(tmpdir(),'zakaria-v114-cdp-'));
 const child=spawn(browserBin,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--disable-background-networking','--no-default-browser-check','--remote-allow-origins=*','--remote-debugging-port=0',`--user-data-dir=${profile}`,url],{stdio:'ignore'});
 let ws;
 try{
  let port;
  for(let i=0;i<60;i++){
   try{const buf=await readFile(join(profile,'DevToolsActivePort'),'utf8');port=Number(buf.split('\n')[0]);if(port>0)break;}catch{}
   if(child.exitCode!==null)throw Error('Chromium stopped unexpectedly');
   await new Promise(r=>setTimeout(r,100));
  }
  if(!port)throw Error('Chromium did not start remote debugging');
  const pages=await getJson(`http://127.0.0.1:${port}/json/list`);
  const tab=pages.find(t=>t.type==='page' && t.url==='about:blank') ?? pages.find(t=>t.type==='page');
  if(!tab?.webSocketDebuggerUrl)throw Error('Preview tab not found');
  ws=new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((yes,no)=>{ws.addEventListener('open',yes,{once:true});ws.addEventListener('error',no,{once:true});});
  let seq=0;const awaiting=new Map();
  ws.addEventListener('message',(ev)=>{try{const msg=JSON.parse(ev.data);if(!msg.id)return;const future=awaiting.get(msg.id);if(!future)return;awaiting.delete(msg.id);msg.error?future.reject(Error(JSON.stringify(msg.error))):future.resolve(msg.result);}catch{}});
  const command=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;awaiting.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
  const js=async expression=>{const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(`Page evaluation: ${JSON.stringify(r.exceptionDetails)}`);return r.result.value;};
  const poll=async (fn)=>{for(let i=0;i<35;i++){const value=await fn();if(value)return value;await new Promise(r=>setTimeout(r,80));}console.error('DEBUG PREVIEW', await js('({ready:document.readyState,url:location.href,active:document.querySelectorAll(\"section.active\").length,title:document.title,body:document.body?.innerText.slice(0,250)})'));throw Error('Timed out waiting for preview to render');};
  await command('Page.enable');
  const tree=await command('Page.getFrameTree');
  await command('Page.setDocumentContent',{frameId:tree.frameTree.frame.id,html:data.toString('utf8')});
  await poll(()=>js('document.readyState === "complete" && !!document.querySelector("section.active")'));
  let checks=0;
  const check=async(name,fn)=>{await fn();checks++;console.log('PASS '+name);};
  await check('preview has exactly seven distinct primary links',async()=>assert.deepEqual(await js('Array.from(document.querySelectorAll("nav.nav a")).map(a=>a.textContent)'),['Daily reflection','Your journey','Ask Zakaria AI','Explore','How it works','Community','Start here ↗']));
  await check('preview visibly discloses non-live status',async()=>assert.match(await js('document.querySelector(".preview-note").textContent'),/not the deployed React app|not a deployed chatbot|not the deployed React app or a live chatbot|NO live AI chat/i));
  for(const [route,label] of labels){
   await check(`click through ${label}`,async()=>{
    await js(`document.querySelector('nav.nav a[data-go="${route}"]').click();true`);
    const current=await poll(()=>js(`location.hash==="#${route}" && document.querySelectorAll('section[data-page].active').length===1 && !!document.querySelector('section[data-page="${route}"].active')`));
    assert.equal(current,true);
    assert.match(await js('document.title'),new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'));
    assert.equal(await js(`document.querySelector('nav.nav a[data-go="${route}"]').getAttribute('aria-current')`),'page');
   });
  }
  await check('start-here preview shows five actual route options',async()=>assert.equal(await js('document.querySelectorAll("section[data-page=start-here] .card").length'),5));
  await check('theme toggle visibly switches dark theme',async()=>{assert.equal(await js('document.body.classList.contains("dark")'),false);await js('document.getElementById("theme").click();true');assert.equal(await js('document.body.classList.contains("dark")'),true);});
  await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await check('mobile Pages menu opens and exposes seven choices',async()=>{
    assert.notEqual(await js('getComputedStyle(document.getElementById("mobileToggle")).display'), 'none');
    await js('document.getElementById("mobileToggle").click();true');
    assert.equal(await js('document.getElementById("mobile").classList.contains("open")'),true);
    assert.equal(await js('document.getElementById("mobileToggle").getAttribute("aria-expanded")'),'true');
    assert.equal(await js('document.querySelectorAll("#mobile a").length'),7);
  });
  await check('mobile selection closes the menu',async()=>{
    await js('document.querySelector("#mobile a[href=\\\"#chat\\\"]").click();true');
    await poll(()=>js('location.hash==="#chat"'));
    assert.equal(await js('document.getElementById("mobile").classList.contains("open")'),false);
    assert.equal(await js('document.getElementById("mobileToggle").getAttribute("aria-expanded")'),'false');
  });
  await check('no chatbot connection is represented by the preview',async()=>assert.match(await js('document.querySelector("section[data-page=chat]").textContent'),/No actual chat service is connected/));
  await command('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  await js('location.hash="#home";true');
  await poll(()=>js('!!document.querySelector("section[data-page=home].active")'));
  const screenshot=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  if(process.env.ZAKARIA_PREVIEW_SCREENSHOT){await writeFile(resolve(process.env.ZAKARIA_PREVIEW_SCREENSHOT),Buffer.from(screenshot.data,'base64'));console.log('Saved actual Chromium preview screenshot.');}
  if(process.env.ZAKARIA_PREVIEW_CREAM_SCREENSHOT){
    await js('document.getElementById("theme").click();true');
    const cream=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    await writeFile(resolve(process.env.ZAKARIA_PREVIEW_CREAM_SCREENSHOT),Buffer.from(cream.data,'base64'));
    console.log('Saved cream-theme Chromium preview screenshot.');
  }
  console.log(`v114 Chromium injected standalone preview interactions: ${checks}/${checks} passed. Not a React build or live backend test.`);
 }finally{
  try{ws?.close();}catch{}
  child.kill('SIGTERM');
  await new Promise(r=>setTimeout(r,150));
  if(child.exitCode===null)child.kill('SIGKILL');
  await rm(profile,{recursive:true,force:true});
  
 }
}
run().catch(err=>{console.error(err);process.exitCode=2});
