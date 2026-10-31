/**
 * v137 real-code guard against trusting the first entry in X-Forwarded-For.
 * These are LOCAL checks: they cannot authenticate a real upstream gateway.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getClientIdentifier } from '../supabase/functions/_shared/client-identifier.ts';
import { extractClientIp } from '../src/zakaria-ai/rate-limit/logic.ts';

const checks=[];
const request = (value, realIp) => new Request('https://example.test/', {
  headers: Object.fromEntries([
    ...(value === undefined ? [] : [['x-forwarded-for', value]]),
    ...(realIp === undefined ? [] : [['x-real-ip', realIp]]),
  ]),
});
const legacy = (value,realIp, trust=true) => extractClientIp(request(value,realIp).headers,trust);
const add=(name,fn)=>checks.push({name,fn});
add('proxy headers untrusted by default',()=>assert.equal(getClientIdentifier(request('203.0.113.5')),null));
add('single canonical IPv4 accepted ONLY with an asserted trusted gateway',()=>assert.equal(getClientIdentifier(request('203.0.113.5'),true),'203.0.113.5'));
add('single canonical IPv6 accepted ONLY with an asserted trusted gateway',()=>assert.equal(getClientIdentifier(request('2001:DB8::5'),true),'2001:db8::5'));
add('two-address forwarded chain rejected',()=>assert.equal(getClientIdentifier(request('198.51.100.50, 203.0.113.5'),true),null));
add('three-address forwarded chain rejected',()=>assert.equal(getClientIdentifier(request('198.51.100.50, 10.0.0.1, 203.0.113.5'),true),null));
add('forwarded chain with extra whitespace rejected',()=>assert.equal(getClientIdentifier(request(' 198.51.100.50 , 203.0.113.5 '),true),null));
add('forwarded chain with empty member rejected',()=>assert.equal(getClientIdentifier(request('203.0.113.5,'),true),null));
add('forwarded chain with leading comma rejected',()=>assert.equal(getClientIdentifier(request(',203.0.113.5'),true),null));
add('forwarded chain containing IPv6 rejected',()=>assert.equal(getClientIdentifier(request('2001:db8::5, 203.0.113.5'),true),null));
add('forwarded chain cannot fall back to potentially spoofable real-ip',()=>assert.equal(getClientIdentifier(request('198.51.100.50, 203.0.113.5','203.0.113.5'),true),null));
add('invalid single forwarded address cannot fall back to real-ip',()=>assert.equal(getClientIdentifier(request('evil.test','203.0.113.5'),true),null));
add('absent forwarded header can use verified real-ip header',()=>assert.equal(getClientIdentifier(request(undefined,'203.0.113.6'),true),'203.0.113.6'));
add('blank forwarded header cannot fall back to real-ip',()=>assert.equal(getClientIdentifier(request('  ','203.0.113.6'),true),null));
add('no address must not make a shared unknown bucket',()=>assert.equal(getClientIdentifier(request(undefined),true),null));
add('frontend mirror also rejects forwarded chains',()=>assert.equal(legacy('198.51.100.50, 203.0.113.5'),null));
add('frontend mirror keeps a verified single address',()=>assert.equal(legacy('203.0.113.5'),'203.0.113.5'));
add('frontend mirror refuses header without explicit trust',()=>assert.equal(legacy('203.0.113.5',undefined,false),null));
add('frontend mirror does not fall back after multi-hop header',()=>assert.equal(legacy('198.51.100.50, 203.0.113.5','203.0.113.5'),null));
add('server-side source still hashes identity before database RPC',()=>{
  const src=readFileSync(fileURLToPath(new URL('../supabase/functions/zakaria-ai-chat/index.ts',import.meta.url)),'utf8');
  assert.match(src,/hashClientIdentifier\(rawClientId, supabaseServiceKey\)/);
  assert.match(src,/if \(!clientId\)[\s\S]*?503/);
});
add('both helpers must explicitly reject a comma rather than splitting it',()=>{
  for(const relative of ['../supabase/functions/_shared/client-identifier.ts','../src/zakaria-ai/rate-limit/logic.ts']){
    const src=readFileSync(fileURLToPath(new URL(relative,import.meta.url)),'utf8');
    assert.match(src,/forwarded\.includes\(","\)/);
    assert.doesNotMatch(src,/forwarded\.split\(","\)\[0\]/);
  }
});
for(const [i,c] of checks.entries()){
  c.fn(); console.log(`PASS v137 ${i+1}: ${c.name}`);
}
console.log(`v137 forwarding-chain regression: ${checks.length}/${checks.length} passed; real proxy overwriting still NOT verified.`);
