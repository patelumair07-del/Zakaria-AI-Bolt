import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const page=readFileSync(fileURLToPath(new URL('../installable-website/index.html',import.meta.url)),'utf8');
const fragment=page.match(/<script>\s*\/\* v120: share([\s\S]*?)<\/script>/);
assert.ok(fragment,'v120 share implementation must exist');
let n=0;
function test(label,fn){fn();n++;console.log('PASS '+label)}
async function atest(label,fn){await fn();n++;console.log('PASS '+label)}
// Extract script without its comment marker so it can be evaluated as ordinary JavaScript.
function setup(href,{share,copy}={}){
 let onClick;const button={addEventListener:(kind,cb)=>{if(kind==='click')onClick=cb}};const status={textContent:''};
 const navigator={};if(share)navigator.share=share;if(copy)navigator.clipboard={writeText:copy};
 const context={URL,window:{location:{href}},navigator,document:{getElementById:id=>id==='pwa-share'?button:id==='pwa-share-status'?status:null}};
 const content='/* v120: share'+fragment[1];
 vm.runInNewContext(content,context,{timeout:500});
 assert.equal(typeof onClick,'function');
 return {click:async()=>await onClick(),status};
}
test('share control exists with accessible status',()=>{assert.match(page,/id="pwa-share"/);assert.match(page,/id="pwa-share-status" role="status" aria-live="polite"/)});
test('seven main tab labels preserved',()=>{for(const label of ['Daily reflection','Your journey','Ask Zakaria AI','Explore','How it works','Community','Start here'])assert.ok(page.includes(label))});
await atest('file HTML does not claim a public URL',async()=>{const s=setup('file:///home/me/zakaria.html');await s.click();assert.match(s.status.textContent,/needs HTTPS hosting/)});
await atest('HTTP preview does not claim a secure share URL',async()=>{const s=setup('http://test.example/index.html');await s.click();assert.match(s.status.textContent,/needs HTTPS hosting/)});
await atest('share API receives only public URL, not hash or query',async()=>{let payload;const s=setup('https://zakaria.ai/index.html?private=1#my-reflection',{share:async v=>{payload=v}});await s.click();assert.equal(payload.url,'https://zakaria.ai/index.html');assert.doesNotMatch(JSON.stringify(payload),/private=1|my-reflection/)});
await atest('clipboard uses real Netlify HTTPS URL while unregistered',async()=>{let copied;const s=setup('https://project.netlify.app/index.html#private',{copy:async v=>copied=v});await s.click();assert.equal(copied,'https://project.netlify.app/index.html');assert.match(s.status.textContent,/copied/)});
await atest('cancelled shares do not falsely claim success',async()=>{const s=setup('https://zakaria.ai/',{share:async()=>{throw Object.assign(Error('cancelled'),{name:'AbortError'})}});await s.click();assert.equal(s.status.textContent,'Sharing cancelled.')});
await atest('failed permission is reported',async()=>{const s=setup('https://zakaria.ai/',{copy:async()=>{throw Error('permission denied')}});await s.click();assert.match(s.status.textContent,/Could not share/)});
await atest('without share API gives manual public URL',async()=>{const s=setup('https://zakaria.ai/#personal');await s.click();assert.match(s.status.textContent,/https:\/\/zakaria.ai\//);assert.doesNotMatch(s.status.textContent,/personal/)});
console.log(`v120 website-share privacy and interaction fixture tests: ${n}/${n} passed.`);
