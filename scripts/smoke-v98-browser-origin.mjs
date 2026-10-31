/** Dependency-free policy tests; browser CORS is NOT authentication. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import { parseAllowedChatOrigins, evaluateChatOrigin } from '../supabase/functions/_shared/chat-origin-policy.ts';
let checks=0;
function check(name, fn){fn();checks++;console.log('PASS',name)}
const MAIN='https://chat.zakaria.example';
const STAGE='https://private-staging.example.org';
const origins=MAIN+', '+STAGE;
check('canonical HTTPS allowlist parsed',()=>assert.deepEqual([...parseAllowedChatOrigins(origins)], [MAIN,STAGE]));
check('duplicate harmless origin deduplicated',()=>assert.equal(parseAllowedChatOrigins(MAIN+','+MAIN).size,1));
check('exact production origin accepted',()=>assert.equal(evaluateChatOrigin(MAIN,origins).allowed,true));
check('exact private staging origin accepted',()=>assert.equal(evaluateChatOrigin(STAGE,origins).allowed,true));
check('accepted origin echoed, never wildcarded',()=>assert.equal(evaluateChatOrigin(MAIN,origins).headers['Access-Control-Allow-Origin'],MAIN));
check('allowed response varies by Origin',()=>assert.equal(evaluateChatOrigin(MAIN,origins).headers.Vary,'Origin'));
check('rejected response also varies by Origin',()=>assert.equal(evaluateChatOrigin('https://evil.example',origins).headers.Vary,'Origin'));
check('rejected origin not reflected',()=>assert.equal('Access-Control-Allow-Origin' in evaluateChatOrigin('https://evil.example',origins).headers,false));
check('direct server probe allowed without browser origin',()=>assert.equal(evaluateChatOrigin(null,origins).allowed,true));
check('server probe never receives wildcard CORS',()=>assert.equal('Access-Control-Allow-Origin' in evaluateChatOrigin(null,origins).headers,false));
check('browser denied without configured allowlist',()=>assert.equal(evaluateChatOrigin(MAIN,'').allowed,false));
check('browser denied with missing allowlist',()=>assert.equal(evaluateChatOrigin(MAIN,undefined).allowed,false));
for(const [name, value] of Object.entries({
 'wildcard':'*',
 'opaque':'null',
 'blank':'',
 'trailing slash':MAIN+'/',
 'insecure http':'http://example.org',
 'localhost http':'http://localhost:5173',
 'bare domain':'example.org',
 'path':MAIN+'/chat',
 'path traversal':MAIN+'/../chat',
 'query':MAIN+'?debug=true',
 'fragment':MAIN+'#hash',
 'username': 'https://a@chat.zakaria.example',
 'password': 'https://a:b@chat.zakaria.example',
 'uppercase host':'https://CHAT.zakaria.example',
 'port marker':'https://chat.zakaria.example:443',
 'javascript':'javascript:alert(1)',
 'data':'data:text/plain,x',
 'comma empty':MAIN+',',
 'empty start':','+MAIN,
 'invalid second':MAIN+',not-an-origin',
 'mixed wildcard':MAIN+',*',
 'newline':MAIN+'\nhttps://evil.example',
 'double slash path':MAIN+'//',
 'question mark':MAIN+'?',
 'fragment marker':MAIN+'#',
})) check('reject configured '+name,()=>assert.equal(parseAllowedChatOrigins(value),null));
check('reject more than 16 origins',()=>assert.equal(parseAllowedChatOrigins(Array.from({length:17},(_,i)=>`https://a${i}.example.org`).join(',')),null));
check('allow exactly 16 origins',()=>assert.equal(parseAllowedChatOrigins(Array.from({length:16},(_,i)=>`https://a${i}.example.org`).join(',')).size,16));
check('reject oversized configuration',()=>assert.equal(parseAllowedChatOrigins(MAIN.repeat(100)),null));
check('reject protocol-confusable suffix',()=>assert.equal(evaluateChatOrigin(MAIN+'.evil.org',MAIN).allowed,false));
check('reject origin with trailing slash',()=>assert.equal(evaluateChatOrigin(MAIN+'/',MAIN).allowed,false));
check('reject opaque browser Origin',()=>assert.equal(evaluateChatOrigin('null',MAIN).allowed,false));
check('reject empty browser Origin header',()=>assert.equal(evaluateChatOrigin('',MAIN).allowed,false));
check('reject insecure browser Origin',()=>assert.equal(evaluateChatOrigin('http://chat.zakaria.example',MAIN).allowed,false));
check('reject case-change browser Origin',()=>assert.equal(evaluateChatOrigin('https://CHAT.zakaria.example',MAIN).allowed,false));
check('a bad second item invalidates whole list',()=>assert.equal(evaluateChatOrigin(MAIN,MAIN+',*').allowed,false));
const source=readFileSync(new URL('../supabase/functions/zakaria-ai-chat/index.ts',import.meta.url),'utf8');
check('Edge handler uses shared origin policy',()=>assert.match(source,/const origin = evaluateChatOrigin\(req\.headers\.get\("Origin"\)/));
check('origin check precedes rate limiter',()=>assert.ok(source.indexOf('const origin = evaluateChatOrigin(')<source.indexOf('const rateLimitResult = await checkRateLimit(clientId)')));
check('origin check precedes privacy processing and Groq',()=>assert.ok(source.indexOf('const origin = evaluateChatOrigin(')<source.indexOf('const bodyResult = await readBoundedJsonRequest(')));
check('no wildcard Access-Control-Allow-Origin in paid chat',()=>assert.doesNotMatch(source,/"Access-Control-Allow-Origin"\s*:\s*"\*"/));
check('origin denial has no CORS allowlist headers',()=>assert.match(source,/if \(!origin\.allowed\) \{[\s\S]*?return jsonResponseWithHeaders\([^;]*403, origin\.headers\)/));
check('preflight uses the matched origin',()=>assert.match(source,/status: 204, headers: \{ \.\.\.corsHeaders, \.\.\.origin\.headers \}/));
console.log(`v98 CORS origin policy: ${checks}/${checks} executable checks passed. Not a deployed endpoint test.`);
