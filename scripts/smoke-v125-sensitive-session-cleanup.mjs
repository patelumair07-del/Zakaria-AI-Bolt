/** v125 sensitive data life-cycle checks (source contracts + executable event handling). */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attachPrivatePageLifecycle } from '../src/features/privacy/page-lifecycle.ts';
import { getTabFromHash } from '../src/features/navigation/full-tabs.ts';
let checks = 0;
function check(name, run) { run(); checks++; console.log(`PASS: ${name}`); }
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const app = read('src/App.tsx');
const account = read('src/components/AccountPanel.tsx');
const help = read('src/components/HelpAndPrivacy.tsx');
const source = read('src/features/privacy/page-lifecycle.ts');
class FakeTarget {
  listeners = new Map();
  addEventListener(type, cb) { const set = this.listeners.get(type) ?? new Set(); set.add(cb); this.listeners.set(type, set); }
  removeEventListener(type, cb) { this.listeners.get(type)?.delete(cb); }
  emit(type, event={}) { for(const cb of this.listeners.get(type) ?? []) cb(event); }
  count(type) { return this.listeners.get(type)?.size ?? 0; }
}
const target = new FakeTarget();
const state = { prompt:'private question', consent:true, transcript:'private answer', recovery:'private recovery token', password:'secret', deletionPassword:'secret2' };
function clearPrivate() { state.prompt=''; state.consent=false; state.transcript=''; state.recovery=''; state.password=''; state.deletionPassword=''; }
const detach=attachPrivatePageLifecycle(target,clearPrivate);
check('pagehide listener attached',()=>assert.equal(target.count('pagehide'),1));
check('pageshow listener attached',()=>assert.equal(target.count('pageshow'),1));
check('does not clear on normal tab navigation',()=>{target.emit('hashchange'); assert.equal(state.prompt,'private question');});
check('does not clear when switching external browser tabs',()=>{target.emit('visibilitychange');assert.equal(state.recovery,'private recovery token');});
check('does not clear initial page show',()=>{target.emit('pageshow',{persisted:false});assert.equal(state.transcript,'private answer');});
check('clears temporary text on leaving document',()=>{target.emit('pagehide',{persisted:true});assert.equal(state.prompt,'');});
check('clears consent on leaving document',()=>assert.equal(state.consent,false));
check('clears chat transcript on leaving document',()=>assert.equal(state.transcript,''));
check('clears recovery token on leaving document',()=>assert.equal(state.recovery,''));
check('clears account password on leaving document',()=>assert.equal(state.password,''));
check('clears deletion password on leaving document',()=>assert.equal(state.deletionPassword,''));
check('back-forward restore clears a revived draft',()=>{state.prompt='restored';target.emit('pageshow',{persisted:true});assert.equal(state.prompt,'');});
check('back-forward restore clears revived consent',()=>{state.consent=true;target.emit('pageshow',{persisted:true});assert.equal(state.consent,false);});
check('back-forward restore clears revived recovery token',()=>{state.recovery='revived';target.emit('pageshow',{persisted:true});assert.equal(state.recovery,'');});
check('normal pageshow never scrubs fresh data',()=>{state.prompt='fresh';target.emit('pageshow',{persisted:false});assert.equal(state.prompt,'fresh');});
check('teardown unregisters handlers',()=>{detach();assert.equal(target.count('pagehide')+target.count('pageshow'),0);});
check('unmounted component no longer clears',()=>{target.emit('pagehide');assert.equal(state.prompt,'fresh');});
const appExit=app.match(/attachPrivatePageLifecycle\(window, \(\) => \{([\s\S]*?)\}\), \[clearChat\]\)/)?.[1];
check('app exit callback is installed',()=>assert.ok(appExit));
check('app exit clears unsent chat input',()=>assert.match(appExit,/setInput\(""\)/));
check('app exit clears history sharing consent',()=>assert.match(appExit,/setIncludeChatHistory\(false\)/));
check('app exit clears chat transcript',()=>assert.match(appExit,/clearChat\(\)/));
check('app exit clears reflection',()=>assert.match(appExit,/setReflectionDraft\(EMPTY_REFLECTION\)/));
check('app exit clears temporary study steps',()=>assert.match(appExit,/setJourneySteps\(\[\]\)/));
check('app exit never writes sensitive values to storage/network',()=>assert.doesNotMatch(appExit,/localStorage|sessionStorage|fetch\(|sendBeacon/));
const accountExit=account.match(/attachPrivatePageLifecycle\(window, \(\) => \{([\s\S]*?)\}\), \[\]\)/)?.[1];
check('account exit callback is installed',()=>assert.ok(accountExit));
for(const [label,pattern] of [
 ['account password',/setPassword\(""\)/],
 ['deletion password',/setDeletePassword\(""\)/],
 ['deletion confirmation',/setDeleteConfirmation\(""\)/],
 ['deletion panel',/setShowDeleteConfirmation\(false\)/],
 ['recovery token',/setRecoveryToken\(null\)/],
 ['new password',/setNewPassword\(""\)/],
 ['confirm new password',/setConfirmNewPassword\(""\)/],
]) check(`account exit clears ${label}`,()=>assert.match(accountExit,pattern));
check('account exit never stores or sends credentials',()=>assert.doesNotMatch(accountExit,/fetch\(|sendBeacon|localStorage|sessionStorage/));
check('valid recovery link already opens Account (not Home)',()=>assert.equal(getTabFromHash('#access_token=example&type=recovery'),'account'));
check('invalid recovery errors already open Account',()=>assert.equal(getTabFromHash('#error=access_denied&error_code=otp_expired'),'account'));
check('usual chat deep link preserved',()=>assert.equal(getTabFromHash('#/tab/chat'),'chat'));
check('help explains recovery form lifetime',()=>assert.match(help,/Recovery tokens and password or account-deletion fields are cleared/));
check('account UI explains returning may require reset email',()=>assert.match(account,/need a new password-reset email/));
check('page lifecycle never auto-sends private content',()=>assert.doesNotMatch(source,/sendBeacon|XMLHttpRequest|fetch\(/));
console.log(`\n${checks}/${checks} v125 private-data lifecycle checks passed.`);
