/**
 * Real Chromium Service Worker / Cache Storage offline smoke test.
 * Unlike mocked PWA fixtures this serves the actual deployable static assets
 * over loopback HTTP (a potentially trustworthy browser origin), registers the
 * actual service worker, verifies the four cache entries and reloads offline.
 * It does NOT prove production HTTPS, install prompts or the React app.
 */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join,resolve,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../installable-website/',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json','.json':'application/json','.png':'image/png'};
const allowed=new Set(['/','/index.html','/sw.js','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png']);
const files=['/index.html','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png'];
function browser(){for(const binary of [process.env.ZAKARIA_TEST_BROWSER,'chromium','chromium-browser','google-chrome']){if(!binary)continue;const r=spawnSync(binary,['--version'],{encoding:'utf8',timeout:2000});if(r.status===0)return binary;}throw Error('BLOCKED: Chrome/Chromium unavailable');}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let healthy=true;
let calls=[];
const server=createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 calls.push({path:pathname,healthy});
 if(!healthy){res.writeHead(503,{'Cache-Control':'no-store'});res.end('offline');return;}
 if(req.method!=='GET'||!allowed.has(pathname)){res.writeHead(404);res.end('not found');return;}
 const localPath=join(root,pathname==='/'?'index.html':pathname.slice(1));
 try{const data=await readFile(localPath);res.writeHead(200,{'Content-Type':mime[extname(localPath)]||'application/octet-stream','Cache-Control':'no-cache','Service-Worker-Allowed':'/','X-Content-Type-Options':'nosniff'});res.end(data);}catch{res.writeHead(404);res.end('missing');}
});
let ws,child,profile;
async function main(){
 try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const origin=`http://127.0.0.1:${server.address().port}`;
 profile=await mkdtemp(join(tmpdir(),'zakaria-v121-real-pwa-'));
 const cleanBrowserEnv={...process.env};
 // Some hosted runners inject invalid D-Bus addresses. Headless Chrome
 // does not need those session/system bus overrides for this localhost test.
 delete cleanBrowserEnv.DBUS_SESSION_BUS_ADDRESS;
 delete cleanBrowserEnv.DBUS_SYSTEM_BUS_ADDRESS;
 let browserStderr='',port=0;
 // Retry STARTUP only, with a new isolated profile. Never retry a failed
 // PWA assertion or fake a successful Chromium verification.
 for(let attempt=1;attempt<=2 && !port;attempt++){
   if(attempt>1){
     await rm(profile,{recursive:true,force:true});
     profile=await mkdtemp(join(tmpdir(),'zakaria-v121-real-pwa-retry-'));
   }
   browserStderr='';
   child=spawn(browser(),['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--disable-background-networking','--no-default-browser-check','--no-proxy-server','--remote-allow-origins=*','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:['ignore','ignore','pipe'],env:cleanBrowserEnv});
   child.stderr.on('data',chunk=>{browserStderr=(browserStderr+String(chunk)).slice(-2400)});
   for(let i=0;i<145;i++){
     try{const data=await readFile(join(profile,'DevToolsActivePort'),'utf8');port=Number(data.split('\n')[0]);if(port)break;}catch{}
     if(child.exitCode!==null || child.signalCode!==null)break;
     await delay(150);
   }
   if(!port){
     if(child.exitCode===null && child.signalCode===null){
       child.kill('SIGTERM');
       await delay(200);
       if(child.exitCode===null && child.signalCode===null)child.kill('SIGKILL');
     }
     if(attempt===2)throw Error('Chromium DevTools startup timeout after two isolated attempts; stderr='+browserStderr.slice(-1200));
     console.error('BLOCKED: Chromium DevTools did not start on first isolated attempt; retrying with a clean profile.');
   }
 }
 const tabs=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 const tab=tabs.find(t=>t.type==='page');assert.ok(tab?.webSocketDebuggerUrl);
 ws=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
 let next=0;const pending=new Map();
 ws.addEventListener('message',e=>{const msg=JSON.parse(e.data);if(!msg.id)return;const resolve=pending.get(msg.id);if(!resolve)return;pending.delete(msg.id);msg.error?resolve.reject(Error(JSON.stringify(msg.error))):resolve.resolve(msg.result)});
 const send=(method,params={})=>new Promise((resolve,reject)=>{let id=++next;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
 const evalJS=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const until=async (check,limit=80)=>{for(let i=0;i<limit;i++){const v=await check();if(v)return v;await delay(100)}throw Error('Timed out verifying Chrome PWA lifecycle')};
 let count=0;const pass=name=>{console.log('PASS '+name);count++};
 await send('Page.enable');await send('Network.enable');
 await send('Page.navigate',{url:origin+'/'});
 try{await until(()=>evalJS('document.readyState === "complete" && !!document.getElementById("pwa-status")'))}catch(e){console.error('BLOCKED BROWSER NAVIGATION:',await evalJS('({url:location.href,ready:document.readyState})'));throw e}
 assert.match(await evalJS('document.body.innerText'),/Zakaria AI/);pass('real loopback HTTP page renders in Chromium');
 assert.equal(await evalJS('window.isSecureContext'),true);pass('localhost is a browser-secure context');
 await until(()=>evalJS('navigator.serviceWorker.ready.then(()=>true)'),60);
 assert.equal(await evalJS('navigator.serviceWorker.getRegistration().then(r => !!r?.active)'),true);pass('real service worker installs and activates');
 const cached=await evalJS(`caches.open('zakaria-static-offline-v132').then(async c=>Promise.all(${JSON.stringify(files)}.map(async p=>!!(await c.match(p)))))`);
 assert.deepEqual(cached,[true,true,true,true]);pass('all four real public assets cached');
 assert.deepEqual(await evalJS(`caches.keys()`),['zakaria-static-offline-v132']);pass('only scoped v129 app cache exists');
 await send('Page.reload',{ignoreCache:false});
 // A normal reload should be controlled by the installed service worker.
 try { await until(()=>evalJS('document.readyState === "complete" && !!navigator.serviceWorker.controller'),120); }
 catch(error) {
  console.error('PWA reload control diagnostic:',await evalJS('({url:location.href,ready:document.readyState,controlled:!!navigator.serviceWorker?.controller,status:document.getElementById("pwa-status")?.textContent})'));
  throw error;
 }
 await until(()=>evalJS('document.getElementById("pwa-status")?.textContent.includes("Offline-ready")'));
 pass('controlled page reports ready only after cache verified');
 assert.equal(await evalJS('document.querySelectorAll("nav.nav a").length'),7);pass('all seven main navigation links render');
 const beforeOffline=calls.length;
 healthy=false;
 await send('Page.reload',{ignoreCache:false});
 await until(()=>evalJS('document.readyState === "complete" && !!document.querySelector("section[data-page=home]")'));
 assert.match(await evalJS('document.body.innerText'),/A little more meaning in every day./);pass('real offline reload serves cached app HTML after HTTP 503');
 assert.ok(calls.slice(beforeOffline).some(c=>c.path==='/'&&!c.healthy));pass('network attempted and failed during offline fallback');
 await evalJS(`document.querySelector('a[data-go="daily-deen"]').click()`);
 await until(()=>evalJS(`location.hash==='#daily-deen' && !!document.querySelector('section[data-page="daily-deen"].active')`));
 pass('offline route navigation continues to work');
 assert.equal(await evalJS('document.querySelectorAll("nav.nav a").length'),7);pass('offline page retains exactly seven main links');
 assert.equal(await evalJS('navigator.serviceWorker.controller !== null'),true);pass('offline page remains controlled by service worker');
 console.log(`v121 real Chromium SW+CacheStorage offline verification: ${count}/${count} passed. Localhost only, NOT remote HTTPS or React.`);
}finally{
 try{ws?.close()}catch{}
 if(child){child.kill('SIGTERM');await delay(120);if(child.exitCode===null)child.kill('SIGKILL')}
 if(profile)await rm(profile,{recursive:true,force:true});
 server.close();
}}
main().catch(e=>{console.error('FAIL real Chromium PWA smoke:',e.stack||e);process.exitCode=2});
