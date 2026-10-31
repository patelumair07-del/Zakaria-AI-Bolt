/** v128 visual-system contract for canonical React + offline + PWA editions.
 * This checks source-level design coherence and offline privacy. Real static Chromium
 * navigation is tested separately; it is NOT evidence of a compiled React build. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=filename=>readFileSync(join(root,filename),'utf8');
const react=read('src/App.tsx'),home=read('src/components/Hero.tsx'),masthead=read('src/components/PageMasthead.tsx');
const reactStyle=read('src/styles/v128-editorial.css');
const offline=read('downloadable-website/index.html'),pwa=read('installable-website/index.html'),preview=read('preview-seven-main-pages.html');
const worker=read('installable-website/sw.js');
const pages=['daily-deen','journey','chat','explore','how-it-works','updates','start-here'];
let n=0;const check=(title,fn)=>{fn();console.log('PASS '+title);n++};
check('v128 editorial stylesheet imported after existing global styles',()=>assert.match(read('src/main.tsx'),/global\.css";\s*import "\.\/styles\/v128-editorial\.css"/));
check('React mounts dedicated editorial masthead',()=>assert.match(react,/<PageMasthead page=\{activeSection\} \/>/));
check('home has real page heading',()=>assert.match(home,/id="v128-hero-heading"/));
check('home preserves Urdu heading',()=>assert.match(home,/language === "ur"/));
check('home retains independent non-endorsement',()=>assert.match(home,/Not an official mosque service/));
check('React pages retain existing depth content',()=>assert.match(react,/<SevenPageDepth current=\{activeSection\}/));
check('forest and cream palette remain in CSS',()=>{assert.match(reactStyle,/#102d23/i);assert.match(reactStyle,/#f8f5ec/i);assert.match(reactStyle,/#e2c184/i)});
check('React includes mobile stacked responsive layout',()=>assert.match(reactStyle,/@media \(max-width:760px\)/));
check('React respects reduced motion',()=>assert.match(reactStyle,/prefers-reduced-motion:reduce/));
check('React has accessible page-aware nav links',()=>{assert.match(masthead,/PAGE_ACTIONS/);assert.match(masthead,/tabPath\(actions\?\.primary.page/);assert.match(masthead,/tabPath\(actions\?\.secondary.page/)});
check('offline and original preview share exact markup',()=>assert.equal(offline,preview));
check('offline website still has no remote script',()=>assert.doesNotMatch(offline,/<script[^>]*src=/));
check('offline CSP still refuses connections',()=>assert.match(offline,/connect-src 'none'/));
check('offline contains no localStorage access',()=>assert.doesNotMatch(offline,/\blocalStorage\s*[.\[]/));
check('PWA only caches public files',()=>{assert.match(worker,/const ASSETS = \['\.\/index\.html','\.\/manifest\.webmanifest','\.\/icons\/icon-192\.png','\.\/icons\/icon-512\.png'\]/);assert.doesNotMatch(worker,/reflection-entry|question-input/)});
check('PWA HTML and worker have matching new revision',()=>{assert.match(pwa,/cacheName='zakaria-static-offline-v132'/);assert.match(worker,/const CACHE = 'zakaria-static-offline-v132'/)});
check('the offline version clearly says it has no actual AI chat',()=>assert.match(offline,/No actual chat service is connected/));
check('desktop masthead uses asymmetrical editorial layout',()=>assert.match(reactStyle,/grid-template-columns:minmax\(0,1\.25fr\)/));
check('the new visual style avoids an all-card uniform layout',()=>assert.match(reactStyle,/page-depth-card:first-child\{grid-row:span 2/));
check('static browser has matching hero and architecture motif',()=>assert.match(offline,/v128-page-art/));
check('downloadable and PWA files carry v128 identity',()=>{assert.match(offline,/Downloadable Offline Website v132/);assert.match(pwa,/Installable Offline Website v132/)});
check('installer readiness block remains present',()=>{assert.match(pwa,/Offline app readiness/);assert.match(pwa,/id="pwa-status"/)});
for(const id of pages){
 check(`${id} has a separate editorial section`,()=>assert.match(offline,new RegExp(`data-page="${id}"[\\s\\S]*?v128-page-hero`)));
 check(`${id} remains a dedicated React masthead`,()=>assert.match(masthead,new RegExp(`"${id}"\\s*:\\s*\\{ index`)));
 check(`${id} retains fully rendered learning depth`,()=>assert.match(offline,new RegExp(`id="deep-${id}"`)));
}
console.log(`v128 redesign contract ${n}/${n} checks passed; compiled React and live backend remain unverified.`);
