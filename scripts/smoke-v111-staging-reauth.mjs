/** Dependency-free read-only staging Auth step-up gate tests. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkStagingAccountReauth } from './check-staging-account-reauth.mjs';
let n=0;
const check=(ok, label)=>{assert.ok(ok,label);n++};
const equal=(actual,expected,label)=>{assert.equal(actual,expected,label);n++};
const rejects=async(fn,label)=>{let failure;try {await fn();} catch(error){failure=error;} assert.ok(failure,`expected rejection: ${label}`);assert.match(String(failure.message),/FAIL: staging Auth step-up evidence was not verified\./,label);n++;};
const origin='https://abcdefghijklmnopqrst.supabase.co';
const key='sb_publishable_1234567890';
const user='00000000-0000-4000-8000-000000000001';
const other='00000000-0000-4000-8000-000000000002';
const now=1_782_808_000;
const jwt=({sub=user, iss=`${origin}/auth/v1`,role='authenticated',amr=[{method:'password',timestamp:now-30}],marker='fresh'}={})=>{
  const encode=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${encode({alg:'HS256',typ:'JWT'})}.${encode({sub,iss,role,amr,marker})}.${encode({test:'signature'})}`;
};
const fresh=jwt();
const refreshed=jwt({amr:[{method:'password',timestamp:now-3600},{method:'token_refresh',timestamp:now-15}],marker:'refreshed'});
let calls=[];
let httpStatus=200;
let forcedId=user;
let forceType='application/json';
let responseBody;
const fetcher=async(url,request)=>{
  calls.push({url,request});
  return new Response(responseBody ?? JSON.stringify({id:forcedId}), {status:httpStatus,headers:{'content-type':forceType}});
};
const run=(a=fresh,b=refreshed,domain=origin,publicKey=key,remote=fetcher)=>checkStagingAccountReauth(domain,publicKey,a,b,remote,now);
check(await run(),'fresh and old refreshed token accepted');
equal(calls.length,2,'two remote Auth user checks');
check(calls.every(c=>c.url===`${origin}/auth/v1/user`),'only read-only Auth endpoint contacted');
check(calls.every(c=>c.request.method==='GET'),'every request GET');
check(calls.every(c=>c.request.credentials==='omit'&&c.request.redirect==='error'&&c.request.cache==='no-store'),'no cookies, redirects or caches');
check(calls.every(c=>c.request.headers.apikey===key),'only public API key');
check(calls[0].request.headers.Authorization===`Bearer ${fresh}`,'fresh JWT sent only as bearer');
check(calls[1].request.headers.Authorization===`Bearer ${refreshed}`,'old refreshed JWT sent only as bearer');
for(const [a,b,label] of [
  [fresh,fresh,'identical tokens'],[refreshed,fresh,'fresh and refreshed swapped'],
  [fresh,jwt({sub:other,marker:'other'}),'cross-account token'],
  [fresh,jwt({iss:'https://evil.example/auth/v1',marker:'evil'}),'wrong issuer'],
  [jwt({role:'service_role'}),refreshed,'service role rejected'],
  [jwt({role:'anon'}),refreshed,'anonymous role rejected'],
  [jwt({amr:[{method:'token_refresh',timestamp:now-1}]}),refreshed,'refresh-only claimed fresh'],
  [jwt({amr:[{method:'password',timestamp:now-3600}]}),refreshed,'stale fresh token'],
  [fresh,jwt({amr:[{method:'password',timestamp:now-20}],marker:'relogin'}),'refresh relogged interactively'],
  [jwt({amr:[{method:'password',timestamp:now+120}],marker:'future'}),refreshed,'future interactive time'],
  ['bad.jwt',refreshed,'malformed JWT'],
  [fresh,'not-a-jwt','invalid old token'],
]) {
  calls=[];
  await rejects(()=>run(a,b),label);
  equal(calls.length,0,`${label} rejected without network`);
}
for(const target of ['https://evil.example','http://abcdefghijklmnopqrst.supabase.co','https://abcdefghijklmnopqrst.supabase.co.evil.example']){
  calls=[];await rejects(()=>run(fresh,refreshed,target),`invalid project ${target}`);
  equal(calls.length,0,'invalid project no network');
}
calls=[];await rejects(()=>run(fresh,refreshed,origin,'secret_key'),'invalid public key');
equal(calls.length,0,'no requests with invalid public key');
for (const [status,typ,body,label] of [
  [401,'application/json',null,'expired remote session'],
  [500,'application/json',null,'staging Auth outage'],
  [200,'text/html',null,'wrong response type'],
  [200,'application/json','not json','malformed JSON'],
  [200,'application/json','{}','missing remote user'],
  [200,'application/json',JSON.stringify({id:other}),'remote identity mismatch'],
]){
  calls=[];httpStatus=status;forceType=typ;responseBody=body;
  if(body===null)responseBody=undefined;
  await rejects(()=>run(),label);
  equal(calls.length,2,`${label} probes no deletion endpoint`);
}
httpStatus=200;forceType='application/json';responseBody=undefined;
const throwing=async()=>{throw Error(`sensitive JWT ${fresh}`)};
await rejects(()=>run(fresh,refreshed,origin,key,throwing),'network errors are sanitized');
const src=readFileSync(new URL('./check-staging-account-reauth.mjs',import.meta.url),'utf8');
check(!src.includes('method: \'POST\''),'staging check never POSTs');
check(!src.includes('zakaria-account-delete'),'never sends account deletion endpoint');
check(!src.includes('SUPABASE_SERVICE_ROLE_KEY'),'service key never consumed');
check(src.includes('readJwtClaims')&&src.includes('hasRecentInteractiveLogin'),'checks same server AMR policy');
console.log(`v111 read-only staging reauthentication checks passed: ${n}/${n}`);
console.log(`SUITE PASS: ${n}/${n}`);
