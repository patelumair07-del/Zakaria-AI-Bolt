/** Actual Chromium navigation and mobile-interaction check for the STANDALONE preview.
 * This injects preview HTML into a local about:blank Chromium tab because sandbox policy blocks local HTTP navigation. It is NOT a React/Vite build check. This checks the downloadable HTML itself.
 */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const previewFile=join(root,'installable-website','index.html');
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
 const profile=await mkdtemp(join(tmpdir(),'zakaria-v118-cdp-'));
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
  await check('preview visibly discloses non-live status',async()=>assert.match(await js('document.querySelector(".preview-note").textContent'),/installable offline website.*NO live AI chat/i));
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
  await check('reflection text is held temporarily and character counter updates',async()=>{
    await js('document.getElementById("reflection-entry").value="My private reflection";document.getElementById("reflection-entry").dispatchEvent(new Event("input"));true');
    assert.equal(await js('document.getElementById("reflection-count").textContent'),'21');
    assert.equal(data.toString('utf8').includes('localStorage.'),false);
  });
  await check('reflection clear empties text and counter',async()=>{
    await js('document.getElementById("reflection-clear").click();true');
    assert.equal(await js('document.getElementById("reflection-entry").value'),'');
    assert.equal(await js('document.getElementById("reflection-count").textContent'),'0');
  });
  await check('seven planner choices update visible progress',async()=>{
    await js('document.querySelectorAll("#journey-steps input")[0].click();document.querySelectorAll("#journey-steps input")[1].click();true');
    assert.equal(await js('document.getElementById("journey-progress-label").textContent'),'2 of 7 activities checked');
    assert.equal(await js('document.getElementById("journey-progress-bar").getAttribute("aria-valuenow")'),'2');
    await js('document.getElementById("journey-reset").click();true');
    assert.equal(await js('document.getElementById("journey-progress-label").textContent'),'0 of 7 activities checked');
  });
  await check('question builder prepares but does not send',async()=>{
    await js('document.getElementById("question-input").value="How should I verify a narration?";document.getElementById("prepare-question").click();true');
    assert.match(await js('document.getElementById("question-result").textContent'),/verify a narration/);
    assert.equal(await js('document.getElementById("download-question").disabled'),false);
    assert.equal(data.toString('utf8').includes('localStorage.'),false);
  });
  await check('skip link focuses main without changing the active tab',async()=>{
    const result=await js(`(()=>{const oldHash=location.hash;document.querySelector('.skip-to-content').click();return {hash:location.hash,oldHash,focused:document.activeElement.id==='main-content'}})()`);
    assert.equal(result.hash,result.oldHash);assert.equal(result.focused,true);
  });
  await check('theme state is announced to assistive technology',async()=>assert.equal(await js('document.getElementById("theme").getAttribute("aria-pressed")'),'true'));
  await check('mobile active route is identified to assistive technology',async()=>assert.equal(await js('document.querySelector("#mobile a[data-mobile-page=chat]").getAttribute("aria-current")'),'page'));
  await check('mobile Escape closes the menu and returns keyboard focus',async()=>{
    const result=await js(`(()=>{const toggle=document.getElementById('mobileToggle'),menu=document.getElementById('mobile');toggle.click();menu.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return {closed:!menu.classList.contains('open'),expanded:toggle.getAttribute('aria-expanded'),focused:document.activeElement===toggle}})()`);
    assert.deepEqual(result,{closed:true,expanded:'false',focused:true});
  });
  await check('refusing a private prompt replacement preserves the existing reflection',async()=>{
    const result=await js(`(()=>{const e=document.getElementById('reflection-entry');e.value='Keep my private writing';window.confirm=()=>false;document.querySelector('.prompt-button').click();return e.value})()`);
    assert.equal(result,'Keep my private writing');
  });
  await check('accepting a private prompt replacement updates the reflection counter',async()=>{
    const result=await js(`(()=>{const e=document.getElementById('reflection-entry');window.confirm=()=>true;document.querySelector('.prompt-button').click();return {text:e.value,count:document.getElementById('reflection-count').textContent}})()`);
    assert.ok(result.text.length>0);assert.equal(result.count,String(result.text.length));
  });
  await check('editing a prepared question blocks downloading obsolete text',async()=>{
    const result=await js(`(()=>{const e=document.getElementById('question-input');e.value+=' Updated';e.dispatchEvent(new Event('input'));return {disabled:document.getElementById('download-question').disabled,text:document.getElementById('question-result').textContent}})()`);
    assert.equal(result.disabled,true);assert.match(result.text,/Prepare it again/);
  });
  await check('changing topic invalidates prior prepared output',async()=>{
    const result=await js(`(()=>{document.getElementById('prepare-question').click();const c=document.getElementById('question-category');c.selectedIndex=1;c.dispatchEvent(new Event('change'));return {disabled:document.getElementById('download-question').disabled,text:document.getElementById('question-result').textContent}})()`);
    assert.equal(result.disabled,true);assert.match(result.text,/Prepare it again/);
  });
  await check('clearing a question also resets its topic and download action',async()=>{
    const result=await js(`(()=>{document.getElementById('clear-question').click();return {value:document.getElementById('question-input').value,category:document.getElementById('question-category').selectedIndex,disabled:document.getElementById('download-question').disabled}})()`);
    assert.deepEqual(result,{value:'',category:0,disabled:true});
  });
  await check('browser pagehide clears private in-memory values',async()=>{
    await js('window.dispatchEvent(new Event("pagehide"));true');
    assert.equal(await js('document.getElementById("question-input").value'),'');
    assert.equal(await js('document.getElementById("reflection-entry").value'),'');
    assert.equal(await js('document.getElementById("download-question").disabled'),true);
  });
  await check('installable website uses only embedded scripts and no external stylesheet',async()=>{
    assert.equal(await js('document.querySelectorAll("script[src],link[rel=stylesheet],img[src^=http]").length'),0);
    assert.equal(await js('document.querySelectorAll("nav.nav a").length'),7);
    assert.match(await js('document.querySelector("meta[http-equiv=Content-Security-Policy]").content'),/connect-src 'self'/);
  });
  await check('PWA readiness banner does not claim offline support without HTTPS',async()=>{
    assert.match(await js('document.getElementById("pwa-status").textContent'), /needs HTTPS or localhost/);
    assert.equal(await js('document.getElementById("pwa-install").hidden'),true);
    await js('document.getElementById("pwa-check").click();true');
    assert.match(await js('document.getElementById("pwa-status").textContent'), /needs HTTPS or localhost/);
  });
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
  console.log(`v118 Chromium verified installable offline HTML interactions: ${checks}/${checks} passed. Not a React build or live backend test.`);
 }finally{
  try{ws?.close();}catch{}
  child.kill('SIGTERM');
  await new Promise(r=>setTimeout(r,150));
  if(child.exitCode===null)child.kill('SIGKILL');
  await rm(profile,{recursive:true,force:true});
  
 }
}
run().catch(err=>{console.error(err);process.exitCode=2});
