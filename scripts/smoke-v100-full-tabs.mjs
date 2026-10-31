import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALL_TABS, TAB_GROUPS, getTabFromHash, groupForTab, tabForId, tabPath, isNavSection } from '../src/features/navigation/full-tabs.ts';
const read = path => fs.readFileSync(path, 'utf8');
const app = read('src/App.tsx');
const header = read('src/components/Header.tsx');
const directory = read('src/components/FeatureDirectory.tsx');
const style = read('src/styles/global.css');
let n = 0;
function check(name, fn) { fn(); n++; console.log(`PASS ${name}`); }
check('six independent navigation groups', () => assert.equal(TAB_GROUPS.length, 6));
check('all expanded full tabs remain independently navigable', () => assert.ok(ALL_TABS.length >= 18));
check('tab IDs are unique', () => assert.equal(new Set(ALL_TABS.map(x=>x.id)).size, ALL_TABS.length));
check('all groups contain at least one tab', () => assert.ok(TAB_GROUPS.every(x=>x.tabs.length)));
check('initial unrecognised tab fails to Home', () => assert.equal(getTabFromHash('#/tab/../../admin'), 'home'));
check('legacy chat hash is understood', () => assert.equal(getTabFromHash('#chat'), 'chat'));
check('legacy learning hash is understood', () => assert.equal(getTabFromHash('#explore'), 'explore'));
check('password recovery fragments open the Account screen', () => assert.equal(getTabFromHash('#access_token=TEST&type=recovery'), 'account'));
check('invalid recovery link also opens Account', () => assert.equal(getTabFromHash('#error_code=access_denied'), 'account'));
check('legacy daily dua fragment opens its dedicated tab', () => assert.equal(getTabFromHash('#daily-dua'), 'duas'));
check('legacy salah fragment opens its dedicated tab', () => assert.equal(getTabFromHash('#salah-tracker'), 'salah'));
check('missing fragment loads Home', () => assert.equal(getTabFromHash(''), 'home'));
check('unrecognised page IDs are rejected', () => assert.equal(isNavSection('admin'), false));
for (const tab of ALL_TABS) {
  check(`tab ${tab.id} has a valid link, group and unique text`, () => {
    assert.equal(getTabFromHash(tabPath(tab.id)), tab.id);
    assert.equal(tabForId(tab.id).label, tab.label);
    assert.ok(groupForTab(tab.id).tabs.some(x=>x.id === tab.id));
    assert.ok(tab.label.length > 2 && tab.description.length > 10);
  });
}
check('seven main pages have semantic navigation and current-page labels', () => {
  assert.match(header, /aria-label="Seven main pages"/);
  assert.match(header, /aria-current=\{active === id \? "page" : undefined\}/);
  assert.match(header, /href=\{tabPath\(id\)\}/);
});
check('seven main-page links use native keyboard-accessible anchors', () => {
  assert.match(header, /<a key=\{id\}/);
  assert.match(header, /event\.preventDefault\(\); onNavigate\(id\)/);
});
check('tab names are sourced from one central registry', () => {
  assert.match(header, /TAB_GROUPS\.map/); assert.match(directory, /TAB_GROUPS\.filter/);
});
check('directory cards open their own full tabs', () => assert.match(directory, /onNavigate\(tab\.id\)/));
check('App mounts only selected non-account feature page', () => assert.match(app, /activeSection !== "account" && activeSection !== "learning-goals" && \(/));
check('App owns chat state independently of the selected tab', () => {
  assert.match(app, /useZakariaChat\(ageCategory, answerMode, includeChatHistory\)/);
  assert.match(app, /activeSection === "chat" && <ChatSection/);
});
check('account panel stays mounted without exposure while hidden', () => {
  assert.match(app, /hidden=\{activeSection !== "account"\}/);
  assert.match(app, /<AccountPanel messages=\{messages\}/);
  assert.match(style, /\.full-page-tab\[hidden\] \{ display: none !important; \}/);
});
check('tab changes can be deep-linked', () => {
  assert.match(app, /window\.history\.pushState/);
  assert.match(app, /tabPath\(section\)/);
});
check('Back/Forward restores the correct tab', () => {
  assert.match(app, /addEventListener\("popstate", restoreTab\)/);
  assert.match(app, /addEventListener\("hashchange", restoreTab\)/);
});
check('unmounting a feature never requires clearing chat', () => {
  const nav = app.slice(app.indexOf('const handleNavigate'), app.indexOf('const handleSend'));
  assert.doesNotMatch(nav, /clearChat\(/);
});
check('pathway example moves directly to the chatbot tab', () => {
  assert.match(app, /const handlePromptClick = useCallback[\s\S]*?handleNavigate\("chat"\)/);
});
check('mobile screens keep feature cards in one column', () => assert.match(style, /\.feature-directory-grid \{ grid-template-columns: 1fr; \}/));
check('main navigation scrolls sideways without hiding controls', () => assert.match(style, /overflow-x: auto/));
check('every feature has a dedicated full-tab case, not a stacked landing section', () => {
  for (const id of ['chat','daily-deen','duas','deen-tools','salah','updates','jamaat','source-review','surah','learning-goals','activities','notebook','explore','visitor','scholar','about']) {
    assert.ok(id === "learning-goals" ? app.includes('id="tab-panel-learning-goals"') && app.includes('hidden={activeSection !== "learning-goals"}') : app.includes(`activeSection === "${id}"`), `screen missing for ${id}`);
  }
});
check('full page is labelled for screen readers', () => {
  assert.doesNotMatch(app, /role="tabpanel"/); assert.match(app, /role="region"/); assert.match(app, /aria-label=\{`\$\{tabForId\(activeSection\)\.label\} page`\}/);
});
check('study notes remain App-owned when switching tabs', () => {
  assert.match(app, /const \[bookmarks, setBookmarks\] = useState/);
  assert.match(app, /activeSection === "notebook" && <StudyNotebook/);
});
check('private history remains opt-in and App-owned', () => {
  assert.match(app, /const \[includeChatHistory, setIncludeChatHistory\] = useState\(false\)/);
  assert.match(app, /onIncludeChatHistoryChange=\{setIncludeChatHistory\}/);
});
check('the home screen has a real full-directory landing view', () => assert.match(app, /<FeatureDirectory onNavigate=\{handleNavigate\} \/>/));
check('production content remains separate from home hero', () => {
  assert.match(app, /activeSection === "home" \? \(/);
  assert.match(app, /<Hero language=\{interfaceLanguage\} \/>/);
});
check('unselected feature panels do not mount while account stays hidden', () => {
  assert.match(app,/activeSection !== "account" && activeSection !== "learning-goals" && \(/);
  assert.doesNotMatch(app,/ALL_TABS\.filter\(/);
});
check('keyboard focus remains visible on the selected page', () => assert.ok(style.includes('.full-page-tab:focus-visible')));
check('loading a saved conversation opens Chat and resets sharing consent', () => {
  const loadHandler = app.slice(app.indexOf('const handleLoadConversation'), app.indexOf('const handleAuthSessionChange'));
  assert.match(loadHandler, /setIncludeChatHistory\(false\)/);
  assert.match(loadHandler, /handleNavigate\("chat"\)/);
});
console.log(`\n${n}/${n} v100 full-tab navigation regression assertions passed.`);
