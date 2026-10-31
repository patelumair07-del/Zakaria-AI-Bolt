import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = file => fs.readFileSync(file, 'utf8');
const state = read('src/features/interface-language.ts');
const app = read('src/App.tsx');
const header = read('src/components/Header.tsx');
const chat = read('src/components/ChatSection.tsx');
const hero = read('src/components/Hero.tsx');
const assertions = [
  [state.includes('value === "ur" ? "ur" : "en"'), 'unknown preference fails to English'],
  [state.includes('catch { return "en"; }'), 'blocked storage fails open to English'],
  [state.includes('catch { /* Language selection still works'), 'blocked writes do not break language choice'],
  [app.includes('language={interfaceLanguage}') && app.includes('onLanguageChange={handleLanguageChange}'), 'React app actually passes language state'],
  [header.includes('onLanguageChange(language === "en" ? "ur" : "en")') && header.includes('aria-label={language === "ur" ? "Switch to English" : "اردو میں پڑھیں"}'), 'Urdu switch is operable and accessible'],
  [hero.includes('language === "ur"'), 'welcome hero offers Urdu wording'],
  [chat.includes('language === "ur"') && chat.includes('chat-language-disclosure'), 'chat intro offers Urdu with partial translation disclosure'],
  [!chat.includes('translateChatHistory') && !app.includes('translateChatHistory'), 'language switch does not silently rewrite religious answers'],
];
for (const [ok, message] of assertions) { assert.ok(ok, message); console.log('PASS ' + message); }
console.log(`${assertions.length}/${assertions.length} language pilot checks passed.`);
