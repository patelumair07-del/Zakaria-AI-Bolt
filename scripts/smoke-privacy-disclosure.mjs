import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const notice = await readFile(new URL("../src/components/PrivacyNotice.tsx", import.meta.url), "utf8");
const accountPanel = await readFile(new URL("../src/components/AccountPanel.tsx", import.meta.url), "utf8");
const chat = await readFile(new URL("../src/components/ChatSection.tsx", import.meta.url), "utf8");
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }

check("privacy disclosure is wired into the account panel", () => {
  assert.match(accountPanel, /import \{ PrivacyNotice \} from "\.\/PrivacyNotice"/);
  assert.match(accountPanel, /<PrivacyNotice \/>/);
});
check("notice clearly labels prototype and no-live-review status", () => {
  assert.match(notice, /Prototype notice/);
  assert.match(notice, /has not yet completed live privacy, security, or religious-content review/);
});
check("notice explains unsaved chat versus explicit saved conversations", () => {
  assert.match(notice, /unless you explicitly save a conversation/);
  assert.match(notice, /Saved conversations are stored in your account only after you choose to save them/);
});
check("notice identifies AI provider processing and relevant external source lookups", () => {
  assert.match(notice, /sent to the app server and may be passed to the configured AI provider/);
  assert.match(notice, /alquran\.cloud/);
  assert.match(notice, /Sunnah\.com/);
  assert.match(notice, /Only the reference is sent to those retrieval endpoints, not the full chat transcript/);
});
check("notice discloses optional, current-message-only safeguarding classification", () => {
  assert.match(notice, /ZAKARIA_AI_SAFEGUARDING_CLASSIFIER_ENABLED/);
  assert.match(notice, /only that current message—not the chat history—is sent/);
  assert.match(notice, /pre-written safety response/);
  assert.match(notice, /privacy and safeguarding approval before enablement/);
});
check("notice discloses localStorage session-token exposure", () => {
  assert.match(notice, /session tokens in localStorage/);
  assert.match(notice, /malicious script in the same origin/);
});
check("notice does not claim account deletion was live-tested", () => {
  assert.match(notice, /has not been tested against a live database/);
  assert.match(notice, /Do not use real personal data/);
});
check("notice describes short-lived HMAC design as unverified deployment intent", () => {
  assert.match(notice, /keyed pseudonymous identifier/);
  assert.match(notice, /have not yet been deployed or independently verified/);
});
check("outdated password-reset-not-implemented claim is gone", () => {
  assert.doesNotMatch(accountPanel, /Password reset is not implemented yet/);
  assert.match(accountPanel, /password recovery/);
});
check("chat notice refers users to the privacy disclosure and warns against sensitive data", () => {
  assert.match(chat, /privacy disclosure before creating an account/);
  assert.match(chat, /Avoid sharing passwords or sensitive personal information/);
});

console.log(`\n${passed}/${passed} privacy-disclosure regression assertions passed.`);
console.log("Scope: UI source checks only. This is a prototype disclosure, not legal approval or evidence of deployed provider/retention settings.");
