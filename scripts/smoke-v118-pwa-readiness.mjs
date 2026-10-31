/** Executable browser-API mocks for the v118 install/readiness UI; NOT a live HTTPS PWA install. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
const root=fileURLToPath(new URL('../',import.meta.url));
const html=readFileSync(join(root,'installable-website/index.html'),'utf8');
const sw=readFileSync(join(root,'installable-website/sw.js'),'utf8');
const marker='/* v119 installable edition:';
const inline=html.slice(html.indexOf(marker),html.indexOf('</script>',html.indexOf(marker)));
assert.ok(inline.length>2000,'PWA script extracted');
let total=0;
const ok=(name,fn)=>{fn();total++;console.log('PASS '+name)};
const asyncOk=async(name,fn)=>{await fn();total++;console.log('PASS '+name)};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const cacheName='zakaria-static-offline-v132';
const expected=['index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'];
function setup({secure=true,protocol='https:',hasWorker=true,hasCache=true,cacheNames=[cacheName],files=expected,controller={scriptURL:'https://example.org/zakaria/sw.js'},registerFails=false}={}){
 const listeners=new Map(),elements=new Map();
 for(const id of ['pwa-status','pwa-check','pwa-install']){
   const elem={id,textContent:'',disabled:false,hidden:id==='pwa-install',handlers:{}, addEventListener(type,cb){this.handlers[type]=cb}};
   elements.set(id,elem);
 }
 const store={match:async u=>files.some(f=>String(u).endsWith('/zakaria/'+f))?{ok:true}:undefined};
 const records={opened:[],registered:0,install:0};
 const caches={keys:async()=>cacheNames,open:async name=>{records.opened.push(name);return store}};
 const swListeners=new Map();
 const serviceWorker={controller,register:async (url,opts)=>{assert.equal(url,'./sw.js');assert.equal(opts.scope,'./');records.registered++;if(registerFails)throw Error('offline');return {};}, addEventListener:(name,cb)=>swListeners.set(name,cb)};
 const navigator=hasWorker?{serviceWorker}:{};
 const window={isSecureContext:secure,addEventListener:(name,cb)=>listeners.set(name,cb)};
 if(hasCache)window.caches=caches;
 const location={protocol,href:'https://example.org/zakaria/index.html#home'};
 runInNewContext(inline,{document:{getElementById:id=>elements.get(id)},window,navigator,caches,location,URL,Promise,Error});
 return {elements,listeners,swListeners,serviceWorker,records,caches, fire:async type=>{listeners.get(type)?.();await tick();await tick()},click:async id=>{await elements.get(id).handlers.click();await tick();await tick()},status:()=>elements.get('pwa-status').textContent};
}
await asyncOk('unsupported file URL reports HTTPS requirement',async()=>{const b=setup({secure:false,protocol:'file:'});assert.match(b.status(),/needs HTTPS or localhost/);await b.click('pwa-check');assert.match(b.status(),/needs HTTPS or localhost/)});
await asyncOk('unsupported browser does not register a worker',async()=>{const b=setup({hasWorker:false});await b.fire('load');assert.equal(b.records.registered,0)});
await asyncOk('cache API absence does not pretend to be ready',async()=>{const b=setup({hasCache:false});await b.fire('load');assert.match(b.status(),/needs HTTPS or localhost/)});
await asyncOk('insecure context disallows registration',async()=>{const b=setup({secure:false});await b.fire('load');assert.equal(b.records.registered,0)});
await asyncOk('missing cache reports not ready',async()=>{const b=setup({cacheNames:[]});await b.fire('load');assert.match(b.status(),/not ready yet/)});
for(const file of expected){
 await asyncOk('missing '+file+' blocks offline-ready message',async()=>{
  const b=setup({files:expected.filter(f=>f!==file)});await b.fire('load');assert.match(b.status(),/incomplete|not ready/);
 });
}
await asyncOk('missing service worker controller requires reload',async()=>{const b=setup({controller:null});await b.fire('load');assert.match(b.status(),/Reload this page/);assert.doesNotMatch(b.status(),/^Offline-ready/)});
await asyncOk('cached controlled page reports offline-ready',async()=>{const b=setup();await b.fire('load');assert.match(b.status(),/^Offline-ready:/)});
await asyncOk('readiness button checks existing cache again',async()=>{const b=setup();await b.fire('load');const count=b.records.opened.length;await b.click('pwa-check');assert.ok(b.records.opened.length>count)});
await asyncOk('readiness button re-enabled after check',async()=>{const b=setup();await b.click('pwa-check');assert.equal(b.elements.get('pwa-check').disabled,false)});
await asyncOk('controllerchange rechecks verified cache',async()=>{const b=setup({controller:null});await b.fire('load');b.serviceWorker.controller={};b.swListeners.get('controllerchange')();await tick();await tick();assert.match(b.status(),/^Offline-ready:/)});
await asyncOk('failed registration does not claim caching',async()=>{const b=setup({registerFails:true});await b.fire('load');assert.match(b.status(),/registration failed/)});
await asyncOk('install button hidden until browser offers event',async()=>{const b=setup();assert.equal(b.elements.get('pwa-install').hidden,true)});
await asyncOk('beforeinstallprompt offers button with no automatic prompt',async()=>{const b=setup();let count=0;b.listeners.get('beforeinstallprompt')({preventDefault(){count++},prompt(){throw Error('auto prompt')}});assert.equal(count,1);assert.equal(b.elements.get('pwa-install').hidden,false)});
await asyncOk('install only opens browser prompt on explicit click',async()=>{const b=setup();let calls=0;b.listeners.get('beforeinstallprompt')({preventDefault(){},prompt:async()=>{calls++},userChoice:Promise.resolve({outcome:'dismissed'})});await b.click('pwa-install');assert.equal(calls,1);assert.match(b.status(),/not confirmed installed yet/)});
await asyncOk('dismissed install never falsely claims success',async()=>{const b=setup();b.listeners.get('beforeinstallprompt')({preventDefault(){},prompt:async()=>{},userChoice:Promise.resolve({outcome:'dismissed'})});await b.click('pwa-install');assert.doesNotMatch(b.status(),/installation was confirmed/)});
await asyncOk('only appinstalled event claims browser installation',async()=>{const b=setup();await b.fire('appinstalled');assert.match(b.status(),/installation was confirmed/)});
await asyncOk('no personal data stored in PWA readiness logic',async()=>{assert.doesNotMatch(inline,/localStorage|sessionStorage|indexedDB|sendBeacon|fetch\(/)});
ok('HTML offers a visible readiness button',()=>assert.match(html,/id="pwa-check"/));
ok('Install button begins hidden',()=>assert.match(html,/id="pwa-install" hidden/));
ok('Cache name is versioned and consistent',()=>assert.match(sw,new RegExp(cacheName)));
ok('SW only allows offline navigation to app shell',()=>assert.match(sw,/u\.pathname !== home && u\.pathname !== scope\.pathname/));
ok('SW never uses any-cache fallback',()=>assert.doesNotMatch(sw,/caches\.match\('\.\/index\.html'\)/));
ok('SW offline fallback confined to current versioned cache',()=>assert.match(sw,/caches\.open\(CACHE\)\.then\(cache => cache\.match\('\.\/index\.html'\)\)/));
ok('SW only intercepts same origin GET',()=>assert.match(sw,/req\.method !== 'GET' \|\| u\.origin !== self\.location\.origin/));
ok('HTML does not advertise connected chat',()=>assert.match(html,/No actual chat service is connected/));
console.log(`v118 executable PWA readiness: ${total}/${total} passed (simulated browser APIs, not HTTPS installation).`);
