import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {transformSync} from 'esbuild';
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

test('Deno TypeScript handler parses as TypeScript',()=>{
 assert.doesNotThrow(()=>transformSync(code,{loader:'ts',format:'esm',target:'es2020'}));
});
test('en.sahih verse retrieval checks returned edition explicitly',()=>{
 assert.match(code,/data\.edition\?\.identifier !== QURAN_EDITION/);
});

 test('edge body reads use stream bounds and timeout through provider consumption',()=>{
 assert.ok(!code.includes('await req.json()'));assert.ok(!code.includes('await groqResponse.json()'));assert.match(code,/readBoundedJson\(req,MAX_TOTAL_PAYLOAD_BYTES/);assert.match(code,/readBoundedJson\(groqResponse,MAX_PROVIDER_RESPONSE_BYTES/);assert.match(code,/finally \{cleanupProvider\(\);\}/);assert.match(code,/allowedBrowserOrigin\(req.headers/);assert.match(code,/JSON.stringify\(verse.englishText\)/);});
