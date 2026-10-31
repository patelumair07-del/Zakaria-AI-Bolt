/** v126 shared editorial contract: 7 fully populated pages, 3 offline views,
 * one React JSON source. Source and fixture checks, not a React runtime build.
 */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=f=>readFileSync(join(root,f),'utf8');
const data=JSON.parse(read('src/data/seven-page-depth.json'));
const offline=read('downloadable-website/index.html');
const pwa=read('installable-website/index.html');
const preview=read('preview-seven-main-pages.html');
const app=read('src/App.tsx');const component=read('src/components/SevenPageDepth.tsx');
const seven=['daily-deen','journey','chat','explore','how-it-works','updates','start-here'];
let n=0;function check(label,fn){fn();n++;console.log(`PASS ${label}`)};
const extract=(html,id)=>{const matches=[...html.matchAll(/<!-- V126-SHARED-BEGIN -->([\s\S]*?)<!-- V126-SHARED-END -->/g)];const matched=matches.find(m=>m[1].includes(`id="deep-${id}"`));assert.ok(matched,`missing shared ${id}`);return matched[1]};
check('only the seven intended shared content pages',()=>assert.deepEqual(Object.keys(data),seven));
check('React main route mounts shared editorial sections',()=>assert.match(app,/<SevenPageDepth current=\{activeSection\}/));
check('React source imports canonical JSON',()=>assert.match(component,/seven-page-depth\.json/));
check('React source exposes accessible page titles',()=>assert.match(component,/aria-labelledby=\{`page-depth-title-/));
check('React source offers actual page navigation',()=>assert.match(component,/onNavigate\(card\.destination as NavSection\)/));
check('React source contains FAQ disclosures',()=>assert.match(component,/<details key=\{entry\.q\}>/));
check('standalone and legacy preview are identical',()=>assert.equal(offline,preview));
check('offline CSP still blocks all connections',()=>assert.match(offline,/connect-src 'none'/));
check('static app continues to disclaim a live chatbot',()=>assert.match(pwa,/NO live AI chat/));
check('all static versions use v126 titles',()=>{assert.match(offline,/Downloadable Offline Website v132/);assert.match(pwa,/Installable Offline Website v132/)});
check('PWA same revision in page and worker',()=>{assert.match(pwa,/cacheName='zakaria-static-offline-v132'/);assert.match(read('installable-website/sw.js'),/const CACHE = 'zakaria-static-offline-v132'/)});
for(const page of seven){
 const o=data[page];
 check(`${page}: meaningful heading and intro`,()=>{assert.ok(o.heading.length>20);assert.ok(o.introduction.length>90);assert.ok(o.eyebrow)});
 check(`${page}: four or five detailed unique cards`,()=>{assert.ok(o.cards.length>=4&&o.cards.length<=5);assert.equal(new Set(o.cards.map(x=>x.title)).size,o.cards.length);for(const c of o.cards){assert.ok(c.body.length>115);assert.ok(seven.includes(c.destination));assert.ok(c.action.length>7)}});
 check(`${page}: three useful checkpoints`,()=>{assert.equal(o.checklist.length,3);for(const x of o.checklist)assert.ok(x.length>35)});
 check(`${page}: three fully answered FAQs`,()=>{assert.equal(o.faq.length,3);for(const x of o.faq){assert.ok(x.q.includes('?'));assert.ok(x.a.length>65)}});
 check(`${page}: long page exists in offline and PWA`,()=>{assert.match(offline,new RegExp(`data-page="${page}"`));assert.match(pwa,new RegExp(`data-page="${page}"`));assert.ok(extract(offline,page).length>1700);assert.equal(extract(offline,page),extract(pwa,page))});
 check(`${page}: all shared cards visible`,()=>{const html=extract(offline,page);for(const c of o.cards){assert.ok(html.includes(c.title),c.title);assert.ok(html.includes(c.action),c.action)}});
 check(`${page}: each FAQ rendered in both offline editions`,()=>{const html=extract(offline,page);for(const q of o.faq)assert.ok(html.includes(q.q.replace(/&/g,'&amp;').replace(/'/g,'&#39;')))});
}
check('no external scripts in downloadable site',()=>assert.doesNotMatch(offline,/<script\b[^>]+src=/));
check('no localStorage in downloadable site',()=>assert.doesNotMatch(offline,/\blocalStorage\s*[.\[]/));
check('offline website does not call fetch',()=>assert.doesNotMatch(offline,/\bfetch\s*\(/));
check('source logo retained',()=>assert.match(offline,/data:image\/png;base64,/));
check('shared style retains mobile column stack',()=>assert.match(offline,/@media\(max-width:710px\)\{\.deep-grid,\.deep-bottom/));
check('shared content has independent status footer',()=>assert.match(offline,/Independent Islamic-learning project/));
console.log(`v126 shared seven long pages: ${n}/${n} checks passed (source contract; not full compiled React build).`);
