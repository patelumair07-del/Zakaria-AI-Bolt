/** v142: blank or whitespace-only X-Forwarded-For must never trigger fallback to an uncontrolled X-Real-IP. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getClientIdentifier } from '../supabase/functions/_shared/client-identifier.ts';
import { extractClientIp } from '../src/zakaria-ai/rate-limit/logic.ts';

let count=0;
const test=(label,fn)=>{fn();console.log(`PASS v142 ${++count}: ${label}`)};
const req=(headers={})=>new Request('https://example.test/',{headers});
const edge=(headers,trust=true)=>getClientIdentifier(req(headers),trust);
const legacy=(headers,trust=true)=>extractClientIp(req(headers).headers,trust);
const blank=[ '', ' ', '\t', '   ', ' \t ' ];
for(const value of blank){
  test(`Edge rejects X-Real-IP fallback when XFF is ${JSON.stringify(value)}`,()=>assert.equal(edge({'x-forwarded-for':value,'x-real-ip':'203.0.113.55'}),null));
  test(`Legacy helper rejects X-Real-IP fallback when XFF is ${JSON.stringify(value)}`,()=>assert.equal(legacy({'x-forwarded-for':value,'x-real-ip':'203.0.113.55'}),null));
}
test('Edge permits a configured verified real-IP when XFF is ABSENT',()=>assert.equal(edge({'x-real-ip':'203.0.113.55'}),'203.0.113.55'));
test('Legacy helper permits a verified real-IP when XFF is ABSENT',()=>assert.equal(legacy({'x-real-ip':'203.0.113.55'}),'203.0.113.55'));
test('Edge accepts a single valid IPv6 XFF value',()=>assert.equal(edge({'x-forwarded-for':'2001:DB8::5'}),'2001:db8::5'));
test('Legacy helper accepts a single valid IPv6 XFF value',()=>assert.equal(legacy({'x-forwarded-for':'2001:DB8::5'}),'2001:db8::5'));
test('Edge refuses malformed XFF despite real-IP fallback',()=>assert.equal(edge({'x-forwarded-for': 'unknown','x-real-ip':'203.0.113.55'}),null));
test('Legacy helper refuses malformed XFF despite real-IP fallback',()=>assert.equal(legacy({'x-forwarded-for': 'unknown','x-real-ip':'203.0.113.55'}),null));
test('Edge rejects proxy headers by default',()=>assert.equal(edge({'x-forwarded-for':'203.0.113.55'},false),null));
test('Legacy helper rejects proxy headers by default',()=>assert.equal(legacy({'x-forwarded-for':'203.0.113.55'},false),null));
test('Both Edge and frontend helpers reject multi-hop XFF',()=>{assert.equal(edge({'x-forwarded-for':'203.0.113.55, 10.0.0.1'}),null);assert.equal(legacy({'x-forwarded-for':'203.0.113.55, 10.0.0.1'}),null)});
const config=readFileSync(new URL('../.github/workflows/zakaria-ai-ci.yml',import.meta.url),'utf8');
const proof=readFileSync(new URL('../.github/workflows/zakaria-real-react-build.yml',import.meta.url),'utf8');
test('Primary GitHub CI requires v142 header precedence test',()=>assert.match(config,/smoke:v142-blank-forwarded/));
test('Real React build CI requires v142 header precedence test',()=>assert.match(proof,/scripts\/smoke-v142-blank-forwarded\.mjs/));
console.log(`v142: ${count}/${count} distinct header-precedence and CI checks passed. All network simulated; gateway trust unverified.`);
