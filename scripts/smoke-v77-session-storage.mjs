import assert from 'node:assert/strict';
import { parseUntrustedStoredSession as parse } from '../src/features/session-storage-validation.ts';
import { readFileSync } from 'node:fs';
const now = 1793180000;
const sample = {
  access_token:'eyJhbGciOiJIUzI1NiJ9.test.signature', refresh_token:'refresh-opaque-long-token', expires_at: now+3600,
  user: { id:'c0a801a0-0011-4000-8000-123456789abc', email:'reader@example.test', user_metadata:{ display_name:'Reader' } }
};
let count=0;
function check(title, fn) { fn(); count++; console.log('PASS', title); }
check('normal session roundtrip retains needed account identity',()=>assert.deepEqual(parse(JSON.stringify(sample),now), sample));
check('null and malformed data rejected',()=>{for(const s of [null,'','null','[]','{}','broken','1','"x"'])assert.equal(parse(s,now),null);});
check('oversized browser storage rejected before JSON parsing',()=>assert.equal(parse('x'.repeat(28001),now),null));
check('forged non-UUID account IDs rejected',()=>{for(const id of ['1','guest','a'.repeat(36),'../../../foo','c0a801a0-0011-4000-8000-123456789abg'])assert.equal(parse(JSON.stringify({...sample,user:{...sample.user,id}}),now),null);});
check('missing tokens rejected',()=>{for(const k of ['access_token','refresh_token']){let bad={...sample};delete bad[k];assert.equal(parse(JSON.stringify(bad),now),null);}});
check('whitespace and oversized tokens rejected',()=>{for(const token of ['a\nbbbbb','aaaa bbbb','x'.repeat(12001),''])assert.equal(parse(JSON.stringify({...sample,access_token:token}),now),null);});
check('invalid and excessively old/future expiries rejected',()=>{for(const v of [0,-1,NaN,now-31*86400,now+8*86400,now+0.1,'123456',Infinity])assert.equal(parse(JSON.stringify({...sample,expires_at:v}),now),null);});
check('expired recently still eligible for refresh',()=>assert.ok(parse(JSON.stringify({...sample,expires_at:now-100}),now)));
check('invalid metadata and oversized email rejected',()=>{for(const meta of ['text',[],null,'x'.repeat(5000)])assert.equal(parse(JSON.stringify({...sample,user:{...sample.user,user_metadata:meta}}),now),null);assert.equal(parse(JSON.stringify({...sample,user:{...sample.user,email:'x'.repeat(255)}}),now),null);});
check('overly large metadata rejected',()=>assert.equal(parse(JSON.stringify({...sample,user:{...sample.user,user_metadata:{hello:'x'.repeat(4500)}}}),now),null));
check('unrecognised top-level storage fields are discarded',()=>assert.equal(parse(JSON.stringify({...sample,service_role:'attacker'}),now)?.service_role,undefined));
check('unrecognised user object fields are discarded',()=>assert.equal(parse(JSON.stringify({...sample,user:{...sample.user,is_admin:true}}),now)?.user.is_admin,undefined));
check('session API uses central validation at both store and read boundaries',()=>{const api=readFileSync(new URL('../src/features/account-api.ts', import.meta.url),'utf8');assert.match(api,/parseUntrustedStoredSession\(raw\)/);assert.match(api,/if \(!validated\) clearStoredSession\(\)/);});
console.log(`\n${count}/${count} session-storage safety assertions passed.`);
