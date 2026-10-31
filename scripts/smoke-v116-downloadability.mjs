/** v116: deterministic downloadable-website structural and isolation contract.
 * Chromium interactions run separately with smoke:v116-browser; React/Vite is NOT built by this fixture.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const site=readFileSync(join(root,'downloadable-website/index.html'),'utf8');
const guide=readFileSync(join(root,'downloadable-website/README.md'),'utf8');
const routes=['daily-deen','journey','chat','explore','how-it-works','updates','start-here'];
let n=0;
function check(name,fn){fn();n++;console.log('PASS '+name);}
check('self-contained HTML document',()=>assert.match(site,/<!doctype html>/i));
check('standalone edition title',()=>assert.match(site,/Downloadable Offline Website v132/));
check('embedded original logo',()=>assert.match(site,/data:image\/png;base64,/));
check('inline stylesheet',()=>assert.match(site,/<style>/));
check('inline JavaScript',()=>assert.match(site,/<script>/));
check('not deployed or live disclosure',()=>assert.match(site,/NO live AI chat/));
check('separate project disclaimer',()=>assert.match(site,/not an official mosque service/));
check('no external scripts',()=>assert.doesNotMatch(site,/<script[^>]+src=/));
check('no external stylesheet',()=>assert.doesNotMatch(site,/<link[^>]+stylesheet/));
check('network connections refused',()=>assert.match(site,/connect-src 'none'/));
check('no localStorage API used',()=>assert.doesNotMatch(site,/\blocalStorage\s*[.\[]/));
check('no fetch calls',()=>assert.doesNotMatch(site,/\bfetch\s*\(/));
check('no XMLHttpRequest',()=>assert.doesNotMatch(site,/new\s+XMLHttpRequest\s*\(/));
check('no cookie writes',()=>assert.doesNotMatch(site,/document\.cookie\s*=/));
for(const route of routes){check('standalone page '+route,()=>assert.match(site,new RegExp('data-page="'+route+'"')));}
check('reflection draft editor',()=>assert.match(site,/id="reflection-entry"/));
check('explicit export control',()=>assert.match(site,/id="reflection-export"/));
check('manual reflection clear control',()=>assert.match(site,/id="reflection-clear"/));
check('reflection length restricted',()=>assert.match(site,/maxlength="4000"/));
check('seven-step journey list',()=>assert.match(site,/id="journey-steps"/));
check('progress bar accessibility',()=>assert.match(site,/aria-valuemax="7"/));
check('journey reset action',()=>assert.match(site,/id="journey-reset"/));
check('question input',()=>assert.match(site,/id="question-input"/));
check('question builder explicit button',()=>assert.match(site,/id="prepare-question"/));
check('no automatic answer generation claim',()=>assert.match(site,/no actual chat service is connected/i));
check('pagehide private clearing',()=>assert.match(site,/addEventListener\('pagehide',clearPrivateMemory\)/));
check('BFCache restore private clearing',()=>assert.match(site,/e\.persisted\)clearPrivateMemory\(\)/));
check('official link cannot be confused with live data',()=>assert.match(site,/Official contact page \(needs internet\)/));
check('screen-reader route status',()=>assert.match(site,/id="route-announcement"/));
check('ZIP extraction instructions',()=>assert.match(guide,/extract\/unzip/i));
check('Android browser opening help',()=>assert.match(guide,/On Android/i));
check('library file not found recovery note',()=>assert.match(guide,/library file not found/i));
check('offline nature explained',()=>assert.match(guide,/no live chatbot/i));
console.log(`v116 downloadable standalone site safety/source checks ${n}/${n} passed; does not prove full React build.`);
