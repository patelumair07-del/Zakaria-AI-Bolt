import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSavedConversationBackup, sanitizeSavedMessages } from '../src/features/saved-conversations-api.ts';
let passed = 0;
function check(name, fn) { fn(); passed++; console.log('PASS '+name); }
const data={
  id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', title:'Checking Islamic sources',
  messages:[{id:'q1',role:'user',content:'How should I check Islamic sources?',status:'live',timestamp:100}],
  created_at:'2026-10-27T09:00:00Z',updated_at:'2026-10-27T09:01:00Z'
};
check('exports valid private chat',()=>{
  const backup=JSON.parse(createSavedConversationBackup([data], 1234));
  assert.equal(backup.format,'zakaria-ai-saved-conversations');
  assert.equal(backup.version,1);
  assert.equal(backup.exportedAt,1234);
  assert.equal(backup.conversations[0].title,data.title);
});
check('contains no session tokens or auth header',()=>{
  const result=createSavedConversationBackup([data],1234);
  assert.ok(!result.includes('refresh_token'));
  assert.ok(!result.includes('access_token'));
});
check('exports only sanitized known fields',()=>{
  const result=JSON.parse(createSavedConversationBackup([{...data,superSecretProperty:'do not export',messages:[{...data.messages[0],hidden:'private extra'}]}],1234));
  assert.ok(!JSON.stringify(result).includes('superSecretProperty'));
  assert.ok(!JSON.stringify(result).includes('private extra'));
});
check('rejects a duplicate chat id',()=> assert.throws(()=>createSavedConversationBackup([data,data],1234),/duplicate/));
check('rejects malformed chat ids',()=> assert.throws(()=>createSavedConversationBackup([{...data,id:'X'}],1234),/invalid/));
check('rejects unsafe message roles',()=> assert.throws(()=>createSavedConversationBackup([{...data,messages:[{...data.messages[0],role:'system'}]}],1234),/invalid/));
check('rejects 21 conversations',()=> assert.throws(()=>createSavedConversationBackup(Array(21).fill(data),1234)));
check('rejects non-integer export timestamp',()=> assert.throws(()=>createSavedConversationBackup([],NaN)));
check('keeps empty export as supported portable JSON',()=> assert.deepEqual(JSON.parse(createSavedConversationBackup([],1234)).conversations,[]));
check('warns backups may contain unverified religious AI answers',()=> assert.match(createSavedConversationBackup([data],1234),/unverified AI answers/));
const ui = await readFile(new URL('../src/components/SavedConversations.tsx', import.meta.url),'utf8');
check('UI supports exporting only after successful loading',()=>assert.match(ui,/!hasLoaded \|\| busy \|\| items\.length === 0/));
check('UI revokes temporary file URL',()=>assert.match(ui,/URL\.revokeObjectURL\(temporaryUrl\)/));
check('UI does not upload a private backup to another server',()=>assert.doesNotMatch(ui,/fetch\s*\(/));
check('UI displays warning about sensitive exports',()=>assert.match(ui,/Do not share them casually/));
check('bad message id is removed before DB mutation',()=>assert.equal(sanitizeSavedMessages([{...data.messages[0],id:''}]).length,0));
check('invalid NaN timestamps removed before DB mutation',()=>assert.equal(sanitizeSavedMessages([{...data.messages[0],timestamp:NaN}]).length,0));
check('infinite timestamp rejected before DB mutation',()=>assert.equal(sanitizeSavedMessages([{...data.messages[0],timestamp:Infinity}]).length,0));
check('invalid role is filtered before DB mutation',()=>assert.equal(sanitizeSavedMessages([{...data.messages[0],role:'system'}]).length,0));
check('overlong message IDs are filtered before DB mutation',()=>assert.equal(sanitizeSavedMessages([{...data.messages[0],id:'x'.repeat(121)}]).length,0));
check('extra message properties never enter saved payload',()=>{
  const cleaned=sanitizeSavedMessages([{...data.messages[0],secretExtra:'hide me'}]);
  assert.equal(cleaned.length,1);
  assert.equal('secretExtra' in cleaned[0],false);
});
check('bogus source metadata cannot survive save sanitization',()=>{
  const cleaned=sanitizeSavedMessages([{...data.messages[0],role:'assistant',source:{reference:'Surah 999:1',sourceUrl:'https://attacker.example/'}}]);
  assert.equal('source' in cleaned[0],false);
});
check('valid messages are retained unchanged in essential fields',()=>{
  const cleaned=sanitizeSavedMessages([data.messages[0]]);
  assert.equal(cleaned[0].content,data.messages[0].content);
  assert.equal(cleaned[0].timestamp,data.messages[0].timestamp);
});
console.log(`Saved-chat export safety checks: ${passed}/${passed} passed`);
