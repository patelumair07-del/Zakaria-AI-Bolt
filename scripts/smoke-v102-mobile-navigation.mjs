import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TAB_GROUPS, ALL_TABS, tabPath, getTabFromHash, tabForId } from '../src/features/navigation/full-tabs.ts';
import { nextMobileMenuOpen } from '../src/features/navigation/mobile-menu-state.ts';
const read = path => fs.readFileSync(path,'utf8');
const header = read('src/components/Header.tsx');
const app = read('src/App.tsx');
const styles = read('src/styles/global.css');
const workflow = read('.github/workflows/zakaria-ai-ci.yml');
let count = 0;
const check=(name,fn)=>{fn(); count++; console.log(`PASS ${name}`);};
for (const tab of ALL_TABS) {
  check(`mobile directory canonical route for ${tab.id}`, () => {
    assert.equal(getTabFromHash(tabPath(tab.id)), tab.id);
    assert.equal(tabForId(tab.id).label, tab.label);
  });
}
check('24 canonical tabs represented',()=>assert.equal(ALL_TABS.length,24));
check('six mobile menu groups represented',()=>assert.equal(TAB_GROUPS.length,6));
check('mobile menu closed by default',()=>assert.match(header,/useState\(false\)/));
check('opens on toggle',()=>assert.equal(nextMobileMenuOpen(false,'toggle'),true));
check('closes on toggle',()=>assert.equal(nextMobileMenuOpen(true,'toggle'),false));
for(const reason of ['navigate','escape','outside','desktop']) {
  check(`${reason} closes an open menu`,()=>assert.equal(nextMobileMenuOpen(true,reason),false));
  check(`${reason} leaves closed menu closed`,()=>assert.equal(nextMobileMenuOpen(false,reason),false));
}
check('menu button reports expanded state',()=>assert.match(header,/aria-expanded=\{mobileMenuOpen\}/));
check('menu button controls the mobile page directory',()=>assert.match(header,/aria-controls="mobile-page-directory"/));
check('page directory is hidden when closed',()=>assert.match(header,/hidden=\{!mobileMenuOpen\}/));
check('menu has a semantic navigation label',()=>assert.match(header,/aria-label="All Zakaria AI pages"/));
check('group headings label their sublists',()=>assert.match(header,/aria-labelledby=\{`mobile-group-\$\{group\.id\}`\}/));
check('menu links navigate via canonical routes',()=>assert.match(header,/href=\{tabPath\(tab\.id\)\}/));
check('menu links report current page',()=>assert.match(header,/aria-current=\{active === tab\.id \? "page" : undefined\}/));
check('menu navigation closes menu',()=>assert.match(header,/nextMobileMenuOpen\(current, "navigate"\)/));
check('mobile route selection returns focus to persistent menu trigger',()=>assert.match(header,/const navigateFromMenu = \(section: NavSection\) => \{[\s\S]*?onNavigate\(section\);[\s\S]*?menuButtonRef\.current\?\.focus\(\);/));
check('desktop More menu route selection returns focus to disclosure summary',()=>assert.match(header,/const navigateFromMoreMenu = \(section: NavSection\) => \{[\s\S]*?moreNavRef\.current\.open = false;[\s\S]*?moreSummaryRef\.current\?\.focus\(\);/));
check('Escape restores focus to toggle',()=>assert.match(header,/menuButtonRef\.current\?\.focus\(\)/));
check('outside clicks only close when outside entire header',()=>{
  assert.match(header,/<header ref=\{mobileNavRef\}/);
  assert.match(header,/mobileNavRef\.current\?\.contains\(event\.target as Node\)/);
});
check('desktop breakpoint dismisses mobile menu',()=>assert.match(header,/matchMedia\("\(min-width: 761px\)"\)/));
check('skip link does not destroy the tab route',()=>{
  assert.match(app,/href="#main-content" onClick=\{handleSkipToContent\}/);
  assert.match(app,/event\.preventDefault\(\);\s*document\.getElementById\("main-content"\)\?\.focus\(\)/);
});
check('main landmark is keyboard focusable',()=>assert.match(app,/id="main-content" tabIndex=\{-1\}/));
check('route titles update with selection',()=>assert.match(app,/document\.title = `\$\{tabForId\(activeSection\)\.label\} \| Zakaria AI`/));
check('screen readers hear current page status',()=>assert.match(app,/aria-live="polite" aria-atomic="true"/));
check('menu CSS is hidden on desktops',()=>assert.match(styles,/\.mobile-nav-toggle-wrap, \.mobile-pages-menu \{ display: none; \}/));
check('menu CSS replaces horizontal tabs on phones',()=>assert.match(styles,/\.quick-links-nav, \.full-tabs-navigation \{ display: none; \}/));
check('closed menu always hidden',()=>assert.match(styles,/\.mobile-pages-menu\[hidden\] \{ display: none !important; \}/));
check('menu scrolls within viewport',()=>assert.match(styles,/max-height: min\(70dvh, 580px\)/));
check('touch targets reach 44 px',()=>assert.match(styles,/\.mobile-page-link \{[\s\S]*?min-height: 44px/));
check('very small screen uses one-column navigation',()=>assert.match(styles,/@media \(max-width: 390px\) \{ \.mobile-pages-list \{ grid-template-columns: 1fr;/));
check('skip link visible to keyboard focus',()=>assert.match(styles,/\.v102-skip-link:focus \{ top: 12px; \}/));
check('reduced-motion preference observed',()=>assert.match(styles,/@media \(prefers-reduced-motion: reduce\)/));
check('old quick links preserved for desktops',()=>assert.match(header,/const QUICK_LINKS/));
check('no reset of chat state in menu navigation',()=>{
  const slice=header.slice(header.indexOf('const navigateFromMenu'),header.indexOf('const groupName'));
  assert.doesNotMatch(slice,/clearChat|setIncludeChatHistory|setAuthSession/);
});
check('external route changes close mobile menu',()=>assert.match(header,/setMobileMenuOpen\(false\);\s*\}, \[active\]\)/));
check('new mobile navigation CI check present',()=>assert.match(workflow,/npm run smoke:v102-mobile-navigation/));
console.log(`\n${count}/${count} v102 mobile navigation checks passed.`);
