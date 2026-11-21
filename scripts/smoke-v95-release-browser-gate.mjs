import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { selectBrowserExecutable } from './select-browser-executable.mjs';
import { inspectDeployedBrowserDom, selectStagingBrowser } from './smoke-staging-browser.mjs';
import { verifyRenderedDom } from './smoke-built-browser.mjs';
import { validateStagingUrl, extractCompiledAssets } from './check-staging-release.mjs';
let checks=0;
function test(label, action){action();checks++;console.log('PASS',label);}
const home = `<!doctype html><html><body><div id="root"><main id="main-content"><h2 id="features-title">Everything has its own space</h2><input id="feature-search"/><nav id="mobile-page-directory" aria-label="All Zakaria AI pages"></nav><button aria-label="اردو میں پڑھیں">اردو</button></main></div></body></html>`;
const chat = `<!doctype html><html><body><div id="root"><main id="main-content"><section id="chat"><h2>How can I help?</h2><input id="chat-input" aria-label="Ask"/><input id="chat-history-opt-in" type="checkbox"/><label>Send recent chat context with my next questions</label><p>Off by default.</p></section></main></div></body></html>`;
test('valid separate Home and Chat DOM accepted',()=>assert.deepEqual(inspectDeployedBrowserDom(home,chat),[]));
test('privacy opt-in gate rejects absent consent control',()=>assert.ok(inspectDeployedBrowserDom(home,chat.replace('id="chat-history-opt-in"','id="missing-opt-in"')).some(x=>x.includes('checkbox'))));
test('privacy opt-in gate rejects on-by-default control',()=>assert.ok(inspectDeployedBrowserDom(home,chat.replace('type="checkbox"','type="checkbox" checked')).some(x=>x.includes('enabled by default'))));
test('privacy opt-in gate rejects missing user disclosure',()=>assert.ok(inspectDeployedBrowserDom(home,chat.replace('Off by default.','History always sent.')).some(x=>x.includes('disclosure'))));
test('existing real React smoke recognises new Home landmarks',()=>assert.equal(verifyRenderedDom(home),true));
test('uncompiled shell fails',()=>assert.match(inspectDeployedBrowserDom('<div id="root"></div>',chat)[0],/not mounted/));
test('body error page fails',()=>assert.ok(inspectDeployedBrowserDom('<html><body>Internal Server Error</body></html>',chat).length));
test('no chat form fails',()=>assert.ok(inspectDeployedBrowserDom(home,chat.replace('id="chat-input"','id="wrong"')).length));
test('no language selector fails',()=>assert.ok(inspectDeployedBrowserDom(home.replace('اردو میں پڑھیں','Missing control'),chat).length));
test('no feature directory fails',()=>assert.ok(inspectDeployedBrowserDom(home.replace('id="feature-search"','id="wrong"'),chat).length));
test('no main fails',()=>assert.ok(inspectDeployedBrowserDom(home.replace('id="main-content"','id="wrong"'),chat).length));
test('output bound fails',()=>assert.match(inspectDeployedBrowserDom('x'.repeat(2_000_001),chat)[0],/oversized/));
test('missing browser fails closed',()=>assert.equal(selectStagingBrowser(['/nonexistent/zakaria-chrome']),null));
test('browser probe skips missing candidates and deduplicates names',()=>{
 const calls=[];
 const selected=selectBrowserExecutable(['missing','missing','working'],(binary,args,options)=>{
  calls.push(binary);assert.deepEqual(args,['--version']);assert.equal(options.killSignal,'SIGKILL');
  return binary==='working'?{status:0}:{status:null,error:{code:'ENOENT'}};
 });
 assert.equal(selected,'working');assert.deepEqual(calls,['missing','working']);
});
test('only the timed-out browser probe gets a bounded second chance',()=>{
 const calls=[];
 const result=selectBrowserExecutable(['slow','missing'],(binary,_args,options)=>{
  calls.push({binary,timeout:options.timeout});
  if(binary==='missing')return {status:null,error:{code:'ENOENT'}};
  return calls.filter(x=>x.binary==='slow').length===2?{status:0}:{status:null,error:{code:'ETIMEDOUT'}};
 });
 assert.equal(result,'slow');assert.deepEqual(calls.map(x=>x.binary),['slow','missing','slow']);
 assert.ok(calls[0].timeout<=3000 && calls[2].timeout<=8000);
});
test('a permanently timed-out browser is never counted as installed',()=>{
 let calls=0;
 assert.equal(selectBrowserExecutable(['slow'],()=>{calls++;return {status:null,error:{code:'ETIMEDOUT'}};}),null);
 assert.equal(calls,2);
});
test('local origin cannot be used as staging',()=>assert.equal(validateStagingUrl('https://localhost'),null));
test('network checks require a canonical URL',()=>assert.equal(validateStagingUrl('https://example.com/private'),null));
test('staging HTML without a compiled stylesheet fails',()=>assert.equal(extractCompiledAssets('<script type="module" src="/assets/index-abcdefghi.js"></script>'),null));
test('staging HTML with extra untrusted script fails',()=>assert.equal(extractCompiledAssets('<link rel="stylesheet" href="/assets/index-abcdefghi.css"><script type="module" src="/assets/index-abcdefghi.js"></script><script src="/assets/hijack-abcdefghi.js"></script>'),null));
const ci = readFileSync(new URL('../.github/workflows/zakaria-ai-ci.yml',import.meta.url),'utf8');
test('CI enforces real staging Chromium gate after HTTP checks',()=>assert.ok(ci.indexOf('run: node scripts/check-staging-release.mjs') < ci.indexOf('run: node scripts/smoke-staging-browser.mjs')));
test('CI also checks browser executable availability',()=>assert.ok(ci.includes('run: node scripts/check-browser-available.mjs')));
console.log(`v96 staging browser privacy and release gate checks passed: ${checks}/${checks}. DOM examples are synthetic, no real staged host was contacted.`);
