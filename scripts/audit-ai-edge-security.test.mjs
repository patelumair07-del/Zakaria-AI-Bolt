import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const code=readFileSync(new URL('../supabase/functions/zakaria-ai-chat/index.ts',import.meta.url),'utf8');
test('edge function verifies real Supabase auth user before provider call',()=>{
 assert.match(code,/supabaseClient\.auth\.getUser/);
 assert.match(code,/user\.is_anonymous/);
 assert.match(code,/const userId = await verifiedAccountId\(req\)/);
});
test('rate limiting cannot fail open on outage',()=>{
 const section=code.slice(code.indexOf('async function checkRateLimit('),code.indexOf('Deno.serve('));
 assert.ok(!section.includes('allowed: true'));
 assert.match(section,/unavailable: true/);
});
test('spoofable forwarded IP headers are not rate keys',()=>{
 assert.ok(!code.includes('getClientIdentifier(req)'));
 assert.ok(!code.includes('req.headers.get("x-forwarded-for")'));
});
test('CORS origin cannot default to any website',()=>{
 assert.ok(!code.includes('"Access-Control-Allow-Origin": "*"'));
 assert.match(code,/ZAKARIA_ALLOWED_ORIGIN/);
});
