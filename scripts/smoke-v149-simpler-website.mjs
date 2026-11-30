/**
 * v149 first-visit usability regressions. All tests are local/source or DOM
 * fixture checks. Real compiled React is separately tested in Chromium CI.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifySimpleHomeDom } from './smoke-built-browser.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const app = read('src/App.tsx');
const home = read('src/components/HomeQuickStart.tsx');
const hero = read('src/components/Hero.tsx');
const header = read('src/components/Header.tsx');
const css = read('src/styles/v149-simple.css');
const entry = read('src/main.tsx');
const nav = read('src/features/navigation/full-tabs.ts');
const depth = read('src/components/SevenPageDepth.tsx');
const browser = read('scripts/smoke-built-browser.mjs');
const checks = [];
const check = (title, fn) => checks.push({ title, fn });

check('real React imports v149 stylesheet after editorial styling', () => {
  assert.match(entry, /v128-editorial\.css";\s*import "\.\/styles\/v149-simple\.css"/);
});
check('clear, meaningful home H1 and Urdu path both remain', () => {
  assert.match(hero, /id="v128-hero-heading"/);
  assert.match(hero, /learn about Islam/);
  assert.match(hero, /language === "ur"/);
});
check('first action opens the existing actual chatbot route', () => {
  assert.match(hero, /className="v128-primary-cta" href=\{tabPath\("chat"\)\}/);
});
check('second action leads beginners to guided start page', () => {
  assert.match(hero, /href=\{tabPath\("start-here"\)\}/);
});
check('homepage does not claim mosque affiliation or production AI', () => {
  assert.match(hero, /Not an official mosque service/);
  assert.match(hero, /AI chat may be unavailable while testing/);
});
check('four accessible quick-choice actions include community navigation', () => {
  const found = [...home.matchAll(/id: "(chat|explore|daily-deen|updates)"/g)].map(m => m[1]);
  assert.deepEqual(found, ['chat','explore','daily-deen','updates']);
  assert.match(home, /Community & the masjid/);
  assert.match(home, /visitor guidance, community information/);
  assert.match(home, /FIRST_STEPS\.map/);
});
check('home buttons navigate using real route state, not fake endpoints', () => {
  assert.match(home, /onClick=\{\(\) => onNavigate\(step\.id\)\}/);
  assert.doesNotMatch(home, /fetch\(|window\.open|localStorage|sendMessage/);
});
check('three button names rely on visible text for accessibility', () => {
  assert.match(home, /<strong>\{step\.title\}<\/strong>/);
  assert.doesNotMatch(home, /aria-label=\{step\.action\}/);
});
check('home mounts four first steps ahead of the advanced tool directory', () => {
  assert.ok(app.indexOf('<HomeQuickStart onNavigate={handleNavigate} />') >
            app.indexOf('<Hero language={interfaceLanguage} />'));
  assert.ok(app.indexOf('<HomeQuickStart onNavigate={handleNavigate} />') <
            app.indexOf('<FeatureDirectory onNavigate={handleNavigate} />'));
});
check('full existing 24-route directory is hidden only behind optional disclosure', () => {
  assert.match(app, /<details className="v149-tools-disclosure">[\s\S]*?<FeatureDirectory onNavigate=\{handleNavigate\} \/>[\s\S]*?<\/details>/);
  assert.match(nav, /TAB_GROUPS/);
});
check('seven fully featured primary pages still render', () => {
  assert.match(app, /isMainPage\(activeSection\)/);
  assert.match(app, /<SevenPageDepth current=\{activeSection\} onNavigate=\{handleNavigate\} \/>/);
  assert.match(depth, /depthData/);
});
check('main-page detailed guides are optionally expandable, not removed', () => {
  assert.match(app, /<details className="v149-page-more">/);
  assert.match(app, /<RelatedPages current=\{activeSection\} onNavigate=\{handleNavigate\} \/>/);
});
check('existing account panel stays mounted while hidden, preserving session', () => {
  assert.match(app, /hidden=\{activeSection !== "account"\}/);
});
check('existing privacy controls and chat transcript remain', () => {
  assert.match(app, /includeChatHistory=\{includeChatHistory\}/);
  assert.match(app, /activeSection === "chat" && <ChatSection/);
});
check('primary desktop header shows only essential destinations', () => {
  assert.match(header, /PRIMARY_QUICK_LINK_IDS = new Set<NavSection>\(\["chat", "daily-deen", "explore", "updates"\]\)/);
  assert.match(header, /aria-label="Seven main pages"/);
});
check('all remaining main pages still exist in accessible More menu', () => {
  assert.match(header, /<details className="v149-more-nav" ref=\{moreNavRef\}>/);
  assert.match(header, /QUICK_LINKS\.filter\(\(\{ id \}\) => !PRIMARY_QUICK_LINK_IDS\.has\(id\)\)/);
  assert.match(header, /tabPath\("account"\)/);
});
check('desktop More menu closes on escape, outside pointer and navigation', () => {
  assert.match(header, /moreNavRef\.current\.open = false/);
  assert.match(header, /event\.key === "Escape"/);
  assert.match(header, /moreSummaryRef\.current\?\.focus\(\)/);
  assert.match(header, /more\.contains\(event\.target as Node\)/);
});
check('mobile main pages remain one tap away', () => {
  assert.match(header, /mobile-pages-list main-pages-list/);
  assert.match(header, /QUICK_LINKS\.map/);
});
check('extra 24 mobile tools open on demand only', () => {
  assert.match(header, /<details className="v149-mobile-more">/);
  assert.match(header, /TAB_GROUPS\.map/);
});
check('canonical deep links, hash routing, and account navigation stay intact', () => {
  assert.match(header, /href=\{tabPath\(tab\.id\)\}/);
  assert.match(app, /getTabFromHash\(window\.location\.hash\)/);
});
check('desktop layout does not require swiping a long nav row', () => {
  assert.match(css, /\.quick-links-nav\s*\{[^}]*align-items:center/);
  assert.match(css, /\.v149-more-links\s*\{/);
});
check('responsive first steps become a single column on mobile', () => {
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /\.v149-choice-grid\{grid-template-columns:1fr/);
});
check('major page mastheads are shorter and more readable', () => {
  assert.match(css, /\.v128-masthead \{display:block;min-height:0/);
  assert.match(css, /\.v128-masthead-number,\.v128-masthead \.v128-arch-scene\{display:none\}/);
});
check('primary buttons and disclosure summaries have keyboard focus indication', () => {
  assert.match(css, /\.v149-choice-card:focus-visible/);
  assert.match(css, /\.v149-tools-disclosure summary:focus-visible/);
  assert.match(css, /\.v149-more-nav > summary:focus-visible/);
});
check('existing forest reading theme is supported', () => {
  assert.match(css, /data-zakaria-theme="forest"/);
});
check('reduced motion preference prevents hover travel', () => {
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /\.v149-choice-card:hover\{transform:none\}/);
});
check('real Chromium smoke requires v149 home structure', () => {
  assert.match(browser, /verifySimpleHomeDom\(home\.stdout\)/);
});
const fixture = '<!doctype html><main><h1>A simpler way to learn about Islam.</h1><section id="v149-choices-title">What would you like to do?<button>Ask about Islam</button><button>Explore &amp; learn</button><button>Reflect today</button><button>Community &amp; the masjid</button></section><details class="v149-tools-disclosure"><summary>See all tools</summary><div id="features-title"></div></details><a href="#/tab/chat">Ask</a></main>';
check('valid four-action Home DOM is accepted by Chromium verifier', () => {
  assert.equal(verifySimpleHomeDom(fixture), true);
});
check('missing community entry point is rejected by Chromium verifier', () => {
  assert.equal(verifySimpleHomeDom(fixture.replace('<button>Community &amp; the masjid</button>', '')), false);
});
check('missing a first step is rejected by Chromium verifier', () => {
  assert.equal(verifySimpleHomeDom(fixture.replace('Reflect today',''),false), false);
});
check('opened-by-default advanced library is rejected', () => {
  assert.equal(verifySimpleHomeDom(fixture.replace('v149-tools-disclosure"><summary','v149-tools-disclosure" open><summary')), false);
});
check('missing clear chat action is rejected', () => {
  assert.equal(verifySimpleHomeDom(fixture.replace('href="#/tab/chat"', 'href="#/tab/none"')), false);
});
check('old overview-only homepage cannot masquerade as simplified UI', () => {
  assert.equal(verifySimpleHomeDom('<html><main id="main-content">Old complex homepage</main></html>'), false);
});

let passed = 0;
for (const {title,fn} of checks) {
  fn();
  console.log('PASS v149 ' + (++passed) + ': ' + title);
}
console.log('v149 simpler website checks: ' + passed + '/' + checks.length + ' passed; local tests only.');
