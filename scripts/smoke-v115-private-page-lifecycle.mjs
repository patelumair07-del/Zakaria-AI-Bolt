/** Real dependency-free lifecycle listener tests + app integration contracts. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attachPrivatePageLifecycle } from '../src/features/privacy/page-lifecycle.ts';
let checks = 0;
const check = (name, fn) => { fn(); checks++; console.log('PASS:', name); };
const source = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const app = source('src/App.tsx');
const code = source('src/features/privacy/page-lifecycle.ts');
const help = source('src/components/HelpAndPrivacy.tsx');
const reflection = source('src/components/PrivateReflectionWorkspace.tsx');
const header = source('src/components/Header.tsx');
const mainPages = source('src/features/navigation/main-pages.ts');
class Target {
  constructor() { this.listeners = new Map(); }
  addEventListener(name, fn) { if (!this.listeners.has(name)) this.listeners.set(name, new Set()); this.listeners.get(name).add(fn); }
  removeEventListener(name, fn) { this.listeners.get(name)?.delete(fn); }
  dispatch(name, event = {}) { for (const fn of this.listeners.get(name) ?? []) fn(event); }
  count(name) { return this.listeners.get(name)?.size ?? 0; }
}
let target = new Target(), cleared = 0;
let detach = attachPrivatePageLifecycle(target, () => cleared++);
check('installs exactly one pagehide listener', () => assert.equal(target.count('pagehide'), 1));
check('installs exactly one pageshow listener', () => assert.equal(target.count('pageshow'), 1));
check('does not install visibilitychange listener', () => assert.equal(target.count('visibilitychange'), 0));
check('does not install hashchange listener', () => assert.equal(target.count('hashchange'), 0));
check('normal in-app route changes retain draft', () => { target.dispatch('hashchange'); assert.equal(cleared, 0); });
check('normal tab hiding retains draft', () => { target.dispatch('visibilitychange'); assert.equal(cleared, 0); });
check('ordinary initial pageshow retains draft', () => { target.dispatch('pageshow', {persisted:false}); assert.equal(cleared, 0); });
check('undefined pageshow persisted does not clear', () => { target.dispatch('pageshow', {}); assert.equal(cleared, 0); });
check('pagehide clears private state', () => { target.dispatch('pagehide', {persisted:false}); assert.equal(cleared, 1); });
check('pagehide when entering bfcache clears', () => { target.dispatch('pagehide', {persisted:true}); assert.equal(cleared, 2); });
check('bfcache pageshow clears again to avoid rehydration', () => { target.dispatch('pageshow', {persisted:true}); assert.equal(cleared, 3); });
check('non-boolean persisted does not clear', () => { target.dispatch('pageshow', {persisted:1}); assert.equal(cleared, 3); });
check('detach removes pagehide listener', () => { detach(); assert.equal(target.count('pagehide'), 0); });
check('detach removes pageshow listener', () => assert.equal(target.count('pageshow'), 0));
check('detached listener never clears again', () => { target.dispatch('pagehide'); target.dispatch('pageshow', {persisted:true}); assert.equal(cleared, 3); });
check('strict-effect setup after cleanup works', () => { detach=attachPrivatePageLifecycle(target, () => cleared++); assert.equal(target.count('pagehide'),1); });
check('strict-effect replay does not multiply callbacks', () => {target.dispatch('pagehide'); assert.equal(cleared,4); detach();});
for(let i=0;i<6;i++){
  check(`attach/detach repeat ${i+1} without listener leak`,()=>{
    const stop=attachPrivatePageLifecycle(target,()=>cleared++);
    target.dispatch('pagehide');
    assert.equal(target.count('pagehide'),1);
    stop();
    assert.equal(target.count('pagehide'),0);
  });
}
check('helper never handles storage data',()=>assert.doesNotMatch(code,/localStorage|sessionStorage|indexedDB/));
check('helper never uploads privacy content',()=>assert.doesNotMatch(code,/fetch\(|sendBeacon|XMLHttpRequest/));
check('app installs the lifecycle cleanup',()=>assert.match(app,/attachPrivatePageLifecycle\(window/));
check('app clears actual private reflection state',()=>assert.match(app,/attachPrivatePageLifecycle\(window, \(\) => \{[\s\S]*?setReflectionDraft\(EMPTY_REFLECTION\)/));
check('app clears current chat state on document exit',()=>assert.match(app,/attachPrivatePageLifecycle\(window, \(\) => \{[\s\S]*?clearChat\(\)/));
check('app clears journey steps on document exit',()=>assert.match(app,/attachPrivatePageLifecycle\(window, \(\) => \{[\s\S]*?setJourneySteps\(\[\]\)/));
check('app clears weekly study marks on document exit',()=>assert.match(app,/attachPrivatePageLifecycle\(window, \(\) => \{[\s\S]*?setWeeklyChecked\(\[\]\)/));
check('chat clear also resets opt-in consent',()=>assert.match(app,/const handleClearChat =[\s\S]*?setIncludeChatHistory\(false\)/));
check('route focus requires a pending navigation',()=>assert.match(app,/if \(shouldFocusRouteRef\.current\)/));
check('route focus uses preventScroll',()=>assert.match(app,/getElementById\("main-content"\)\?\.focus\(\{ preventScroll: true \}\)/));
check('main landmark accepts programmatic focus',()=>assert.match(app,/<main className="app-main" id="main-content" tabIndex=\{-1\}/));
check('navigation focus only requested when route changes',()=>assert.match(app,/if \(section !== activeSection\) shouldFocusRouteRef\.current = true/));
check('Back/Forward route changes request focus',()=>assert.match(app,/const restoreTab = \(\) => \{\s*shouldFocusRouteRef\.current = true/));
check('seven main pages retained',()=>assert.equal((mainPages.match(/^  \{ id: /gm)??[]).length,7));
check('main header uses original navigation',()=>assert.match(header,/const QUICK_LINKS = MAIN_PAGES/));
check('reflection help documents bfcache clearing',()=>assert.match(help,/Back\/Forward cache/));
check('reflection component documents bfcache clearing',()=>assert.match(reflection,/Back\/Forward history/));
check('no unreviewed network calls introduced in app lifecycle handler',()=>assert.doesNotMatch(app.slice(app.indexOf('attachPrivatePageLifecycle(window'),app.indexOf('attachPrivatePageLifecycle(window')+340),/fetch\(|sendBeacon|localStorage/));
check('same-route navigation avoids unnecessary focus hijack',()=>assert.match(app,/section !== activeSection/));
console.log(`\n${checks}/${checks} v115 private-page lifecycle and accessible navigation checks passed.`);
