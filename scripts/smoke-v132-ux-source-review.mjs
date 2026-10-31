/** v132 reviewed website + offline source-review safety, dependency-free source contract.
 * The actual interactive behavior is separately checked in headless Chromium.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=name=>readFileSync(join(root,name),'utf8');
const html=read('installable-website/index.html');
const standalone=read('downloadable-website/index.html');
const preview=read('preview-seven-main-pages.html');
const worker=read('installable-website/sw.js');
const masthead=read('src/components/PageMasthead.tsx');
let n=0;
const ok=(name,assertion)=>{assertion();n++;console.log('PASS '+name)};
const routes=['daily-deen','journey','chat','explore','how-it-works','updates','start-here'];
for(const route of routes){
  ok('standalone '+route+' hero no longer links to itself',()=>{
    const part=html.split(`<section data-page="${route}">`)[1]?.split('</section>')[0];
    assert.ok(part,'missing route');
    const hero=part.split('</div></div><div class="v128-page-art"')[0];
    assert.ok(!hero.includes(`href="#${route}"`),'hero links to its own route');
  });
  ok('React '+route+' masthead has intentional, distinct destinations',()=>{
    const part=masthead.match(new RegExp(`"${route}": \\{primary:\\{page:"([^"]+)",label:"([^"]+)"\\},secondary:\\{page:"([^"]+)",label:"([^"]+)"\\}\\}`));
    assert.ok(part, 'missing route actions');
    assert.notEqual(part[1],route);
    assert.notEqual(part[3],route);
    assert.notEqual(part[1],part[3]);
  });
}
ok('React Explore links directly to its existing reviewed source page',()=>assert.match(masthead,/"explore": \{primary:\{page:"source-review"/));
ok('offline editions preserve exact reviewed content',()=>assert.equal(preview,standalone));
ok('all 3 public editions offer the same offline source-review tool',()=>{
  for(const source of [html,standalone,preview]){
    assert.match(source,/id="source-check-workspace"/);
    assert.match(source,/id="source-review-create"/);
    assert.match(source,/id="source-review-export" disabled/);
    assert.match(source,/This tool does not look up or authenticate any reference/);
  }
});
ok('private review has 5 distinct user-confirmed steps',()=>assert.equal((html.match(/data-source-step=/g)||[]).length,5));
ok('source workspace has strict per-field lengths',()=>{assert.match(html,/id="source-reference"[^>]*maxlength="220"/);assert.match(html,/id="source-notes"[^>]*maxlength="1000"/)});
ok('source workspace requires reference and prevents stale prepared export',()=>{assert.match(html,/if\(!reference\)/);assert.match(html,/function invalidateSource\(\)/);assert.match(html,/preparedSource=''/)});
ok('private source review is never treated as a verified fatwa or narration',()=>{assert.match(html,/NOT AUTHENTICATED/);assert.match(html,/No source was fetched or authenticated/);assert.match(html,/No personal ruling presented without qualified scholarly advice/)});
ok('source-review output uses textContent rather than HTML injection',()=>{assert.match(html,/sourceOutput\.textContent=preparedSource/);assert.doesNotMatch(html,/sourceOutput\.innerHTML\s*=/)});
ok('review is cleared on pagehide or BFCache restore',()=>{assert.match(html,/function clearPrivateMemory\(\)[\s\S]{0,600}resetSource\(\)/);assert.match(html,/pageshow.*clearPrivateMemory/)});
ok('offline source review is reachable from Explore hero',()=>{assert.match(html,/id="source-review-jump"/);assert.match(html,/source-check-workspace'\)\.scrollIntoView/)});
ok('no local storage, external scripts or hidden network service',()=>{
  assert.doesNotMatch(html,/\blocalStorage\s*[.\[]/);
  assert.doesNotMatch(standalone,/<script\s+src=/i);
  assert.match(standalone,/connect-src 'none'/);
  assert.match(html,/No actual chat service is connected/);
});
ok('new cache version is consistent with actual service worker',()=>{assert.match(html,/cacheName='zakaria-static-offline-v132'/);assert.match(worker,/const CACHE = 'zakaria-static-offline-v132'/)});
ok('public service worker still caches exactly 4 static assets',()=>{assert.match(worker,/const ASSETS = \['\.\/index\.html','\.\/manifest\.webmanifest','\.\/icons\/icon-192\.png','\.\/icons\/icon-512\.png'\]/);assert.doesNotMatch(worker,/source-notes|reflection-entry|chat-history/)});
const assets=JSON.parse(read('installable-website/release-fingerprints.json')).assets;
for(const asset of Object.keys(assets)){
  ok('public fingerprint matches reviewed file bytes: '+asset,()=>{
    const digest=createHash('sha256').update(readFileSync(join(root,'installable-website',asset))).digest('hex');
    assert.equal(digest,assets[asset]);
  });
}
ok('tool is visually readable in dark mode and does not hide focus outline',()=>{assert.match(html,/source-check-workspace input::placeholder/);assert.match(html,/body\.dark \.source-check-workspace input::placeholder/);assert.match(html,/source-check-workspace input:focus-visible/)});
ok('sticky header does not cover source-tool heading on jump',()=>assert.match(html,/#source-check-workspace\{scroll-margin-top:112px\}/));
ok('standalone output is not a server account or officially endorsed product',()=>{assert.match(standalone,/Independent project; not an official mosque service/);assert.match(standalone,/NO live AI chat/)});
console.log(`v132 source-review and visual UX contract: ${n}/${n} passed. Actual desktop/mobile Chromium interactions are tested separately; no real AI connection claimed.`);
