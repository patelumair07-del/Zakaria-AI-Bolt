import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let count=0;function check(label,fn){fn();count++;console.log('PASS',label)}
const src=readFileSync(new URL('../supabase/functions/zakaria-account-delete/index.ts',import.meta.url),'utf8');
check('account-deletion responses carry no-store regardless of success or error',()=>{assert.match(src,/Cache-Control": "no-store/);assert.match(src,/headers: \{ \.\.\.corsHeaders, "Content-Type"/);});
check('deletion responses cannot be mistaken for HTML',()=>assert.match(src,/X-Content-Type-Options": "nosniff"/));
check('deletion responses have explicit JSON UTF-8 content type',()=>assert.match(src,/Content-Type": "application\/json; charset=utf-8"/));
check('deletion still verifies the bearer with Auth, not request-provided IDs',()=>{assert.match(src,/auth\.getUser\(tokenMatch\[1\]\)/);assert.match(src,/auth\.admin\.deleteUser\(data\.user\.id\)/);});
check('service-role key remains server-only',()=>{assert.match(src,/Deno\.env\.get\("SUPABASE_SERVICE_ROLE_KEY"\)/);assert.doesNotMatch(src,/return jsonResponse\(.*serviceRoleKey/);});
console.log(`\n${count}/${count} account deletion privacy contracts passed (source-only).`);
