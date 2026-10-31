import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAIN_BROWSER_ROUTES, MAIN_BROWSER_HEADINGS, verifyPrimaryPageDom } from './smoke-built-browser.mjs';
let n=0;
const test=(name,fn)=>{fn();n++;console.log('PASS:',name)};
test('seven main pages exactly',()=>assert.deepEqual(MAIN_BROWSER_ROUTES.map(([id])=>id),['daily-deen','journey','chat','explore','how-it-works','updates','start-here']));
for(const [id,label] of MAIN_BROWSER_ROUTES){
  const nav=`<nav aria-label="Seven main pages"><a href="#/tab/${id}" aria-current="page">${label}</a></nav>`;
  const chat=id==='chat'?'<section id="chat"><textarea id="chat-input"></textarea><input id="chat-history-opt-in"/>Off by default.</section>':'';
  const dom=`<html><body>${nav}<main id="main-content"><section id="tab-panel-${id}" aria-label="${label} page"><h1>${MAIN_BROWSER_HEADINGS[id]}</h1>${chat}</section></main></body></html>`;
  test(`accept ${id} fixture`,()=>assert.equal(verifyPrimaryPageDom(dom,id,label),true));
  test(`reject missing ${id} panel`,()=>assert.equal(verifyPrimaryPageDom(dom.replace(`tab-panel-${id}`,'wrong-panel'),id,label),false));
  test(`reject missing ${id} main heading`,()=>assert.equal(verifyPrimaryPageDom(dom.replace(`<h1>${MAIN_BROWSER_HEADINGS[id]}</h1>`,'<h1>Missing</h1>'),id,label),false));
  test(`reject missing ${id} selected navigation`,()=>assert.equal(verifyPrimaryPageDom(dom.replace('aria-current="page"','aria-current="false"'),id,label),false));
  test(`reject missing ${id} route link`,()=>assert.equal(verifyPrimaryPageDom(dom.replace(`href="#/tab/${id}"`,'href="#/tab/wrong"'),id,label),false));
  test(`reject missing ${id} primary nav landmark`,()=>assert.equal(verifyPrimaryPageDom(dom.replace('aria-label="Seven main pages"','aria-label="Wrong"'),id,label),false));
}
const source=readFileSync(new URL('./smoke-built-browser.mjs',import.meta.url),'utf8');
test('real compiled browser loops through main routes',()=>assert.match(source,/for \(const \[route, label\] of MAIN_BROWSER_ROUTES\)/));
test('actual dist requirement preserved',()=>assert.match(source,/No compiled React app in dist\//));
test('full-page sections are page regions, not ARIA tabpanels',()=>{const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');assert.doesNotMatch(app,/role="tabpanel"/);assert.match(app,/role="region"/);});
test('browser errors fail closed',()=>assert.match(source,/Browser smoke failed on \$\{label\}/));
console.log(`v114 seven-page compiled-browser contract ${n}/${n} passed. Fixtures only; real compiled browser requires npm build.`);
