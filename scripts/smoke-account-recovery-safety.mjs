import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const client = await readFile(new URL('../src/features/account-api.ts', import.meta.url), 'utf8');
const ui = await readFile(new URL('../src/components/AccountPanel.tsx', import.meta.url), 'utf8');
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }

check('password reset uses Supabase Auth recovery endpoint with an encoded redirect', () => {
  assert.match(client, /recover\?redirect_to=\$\{encodeURIComponent\(redirect\.toString\(\)\)\}/);
  assert.match(client, /await authRequest\([^,]+, \{ email: cleanEmail \}\)/);
});
check('reset redirect rejects non-HTTP(S), credentials, and fragments', () => {
  assert.match(client, /redirect\.protocol !== "https:" && !isDevLoopback/);
  assert.match(client, /redirect\.username \|\| redirect\.password/);
  assert.match(client, /redirect\.hash \|\| redirect\.search \|\| redirect\.pathname !== "\/"/);
  assert.match(client, /redirect\.origin !== window\.location\.origin/);
});
check('recovery tokens are read only from a recovery-type URL fragment and removed from the address bar', () => {
  assert.match(ui, /hash\.get\("type"\) === "recovery" && recoveryAccessToken/);
  assert.match(ui, /window\.history\.replaceState/);
});
check('reset form requires matching new passwords and bounded password length', () => {
  assert.match(ui, /newPassword !== confirmNewPassword/);
  assert.match(ui, /minLength=\{8\} maxLength=\{128\}/);
  assert.match(ui, /Back to sign in/);
  assert.match(client, /password\.length < 8 \|\| password\.length > 128/);
});
check('password update uses a PUT request with the recovery token as bearer auth', () => {
  assert.match(client, /method: "PUT"/);
  assert.match(client, /Authorization: `Bearer \$\{accessToken\}`/);
});
check('successful password update clears any older stored session', () => {
  assert.match(client, /export async function updatePassword/);
  assert.match(client, /clearStoredSession\(\);/);
});
check('sign-in UI exposes password reset without confirming whether an account exists', () => {
  assert.match(ui, /Forgot password\? Send reset email/);
  assert.match(ui, /If an account exists for that email/);
});

console.log(`\n${passed}/${passed} account-recovery source-safety smoke assertions passed.`);
console.log('Scope: source-structure smoke checks only; live email delivery, redirect allowlisting, and password update were not tested against Supabase.');
