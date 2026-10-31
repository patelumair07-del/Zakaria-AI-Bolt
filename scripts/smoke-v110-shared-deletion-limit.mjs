/** v110: executable mock of the real account deletion handler plus strict SQL contracts.
 * No live DB is used; disposable PostgreSQL test is a separate release gate.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { evaluateChatOrigin } from '../supabase/functions/_shared/chat-origin-policy.ts';
import * as guard from '../supabase/functions/_shared/account-delete-guard.ts';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const [sql, edge, regression, packageFile, runner, ci] = await Promise.all([
  'supabase/migrations/20261029220000_add_shared_account_deletion_attempt_limit.sql',
  'supabase/functions/zakaria-account-delete/index.ts',
  'scripts/postgres-migration-smoke.sql', 'package.json',
  'scripts/verify-offline.mjs', '.github/workflows/zakaria-ai-ci.yml',
].map(read));
let n=0;
const ok=(condition, description)=>{assert.ok(condition,description);n++;};
const eq=(actual,expected,description)=>{assert.equal(actual,expected,description);n++;};

// SQL security and deploy-order contracts.
ok(sql.includes('REFERENCES auth.users(id) ON DELETE CASCADE'), 'deleted Auth accounts cascade private attempt rows');
ok(sql.includes('PRIMARY KEY REFERENCES'), 'only one counter per Auth account');
ok(sql.includes('ENABLE ROW LEVEL SECURITY'), 'attempt table enables RLS');
ok(/REVOKE ALL ON TABLE .* FROM PUBLIC, anon, authenticated/.test(sql), 'no public table privileges');
ok(/GRANT SELECT, INSERT, UPDATE, DELETE .* TO service_role/.test(sql), 'service role can reserve');
ok(/REVOKE EXECUTE ON FUNCTION .* FROM PUBLIC, anon, authenticated/.test(sql), 'no public RPC execution');
ok(/GRANT EXECUTE ON FUNCTION .* TO service_role/.test(sql), 'service role granted RPC execution');
ok(sql.includes('SET search_path = pg_catalog, public'), 'security definer pins safe search_path');
ok(sql.includes("interval '10 minutes'"), 'rolling 10-minute attempt windows');
ok(sql.includes('LEAST(w.attempt_count + 1, 6)'), 'counter saturates denied at 6');
ok(sql.includes('ON CONFLICT (account_id) DO UPDATE'), 'atomic across function instances');
ok(sql.includes("interval '1 day'"), 'stale counter opportunistic cleanup documented');
ok(sql.includes('p_account_id uuid'), 'UUID verified subject required by RPC');
ok(sql.includes('request_at timestamptz := clock_timestamp()'), 'DB clock, not client timestamp');
ok(!sql.includes('p_window_started_at'), 'caller cannot control rolling window');
ok(!sql.includes('CREATE POLICY'), 'no public RLS policy opened');
ok(regression.includes('shared account deletion guard is service-role only'), 'disposable PG integration test added');
ok(regression.includes('Expired deletion window did not reset'), 'PG runner checks window reset');
ok(regression.includes('Deleted Auth account left a deletion attempt counter'), 'PG runner checks cascade');
ok(regression.includes("n <> 6"), 'PG runner checks 6th denial');
ok(edge.includes('await adminClient.rpc("reserve_account_deletion_attempt"'), 'handler invokes DB RPC');
ok(!edge.includes('allowDeletionAttempt('), 'handler never falls back to in-memory Map');
ok(edge.includes('if (attemptCount > MAX_DELETE_ATTEMPTS)'), 'handler denies sixth attempt');
ok(/reservationError \|\| typeof reserved !== "number"/.test(edge), 'RPC failures fail closed');
ok(edge.indexOf('reserve_account_deletion_attempt') < edge.indexOf('await req.text()'), 'rate reservation before reading request body');
ok(edge.indexOf('reserve_account_deletion_attempt') < edge.indexOf('hasRecentInteractiveLogin('), 'failed step-up attempts consume quota');
ok(edge.includes('auth.getUser(tokenMatch[1])'), 'caller verified with Auth first');
ok(edge.includes('auth.admin.deleteUser(data.user.id)'), 'only verified user ID deleted');
ok(JSON.parse(packageFile).scripts['smoke:v110-deletion-db'].includes('v110-shared-deletion-limit'), 'npm command for new smoke suite');
ok(runner.includes('smoke-v110-shared-deletion-limit.mjs'), 'offline runner includes new suite');
ok(ci.includes('smoke:v110-deletion-db'), 'CI runs new smoke suite');

// Actual Edge function evaluated twice as two independent instances. Both use
// the same simulated DB RPC state; legacy process-local limit would fail this.
const env={ ZAKARIA_AI_ALLOWED_ORIGINS:'https://app.zakaria.example', SUPABASE_URL:'https://test.supabase.example', SUPABASE_ANON_KEY:'anon', SUPABASE_SERVICE_ROLE_KEY:'service' };
const idA='00000000-0000-4000-8000-000000000001', idB='00000000-0000-4000-8000-000000000002';
let activeUser=idA, authError=null, dbError=null, dbThrow=false, forcedResult=undefined, deletionError=null;
let authCalls=0, rpcCalls=0, deleteCalls=0, lastDeleted=null, lastRpcName=null, lastRpcId=null;
const counts=new Map();
const fakeClient=(_url,key)=>key==='anon' ? {auth:{getUser:async()=>{authCalls++;return {data:{user:activeUser?{id:activeUser}:null},error:authError};}}} : {
  rpc:async(name,params)=>{
    rpcCalls++; lastRpcName=name;lastRpcId=params.p_account_id;
    if(dbThrow)throw Error('simulated database outage');
    if(dbError)return {data:null,error:new Error('simulated database rejection')};
    if(forcedResult!==undefined)return {data:forcedResult,error:null};
    const updated=Math.min(6,(counts.get(params.p_account_id)||0)+1);counts.set(params.p_account_id,updated);
    return {data:updated,error:null};
  },auth:{admin:{deleteUser:async id=>{deleteCalls++;lastDeleted=id;return {error:deletionError};}}},
};
const originalDeno=globalThis.Deno;
globalThis.__v110Client=fakeClient;globalThis.__v110Origin=evaluateChatOrigin;globalThis.__v110Guard=guard;
const injectable=edge.replace('import { createClient } from "npm:@supabase/supabase-js@2.49.1";', 'const createClient=globalThis.__v110Client;')
  .replace('import { evaluateChatOrigin } from "../_shared/chat-origin-policy.ts";', 'const evaluateChatOrigin=globalThis.__v110Origin;')
  .replace(/import \{([^}]*)\} from "\.\.\/_shared\/account-delete-guard\.ts";/, 'const {$1}=globalThis.__v110Guard;');
let currentHandler;
globalThis.Deno={env:{get:k=>env[k]},serve:fn=>{currentHandler=fn;}};
const code=stripTypeScriptTypes(injectable,{mode:'strip'});
const handlers=[];
for(let i=0;i<2;i++){
  await import(`data:text/javascript;base64,${Buffer.from(code+`\n// edge-instance-${i}\n`).toString('base64')}`);
  handlers.push(currentHandler);
}
const jwt=(age=0,method='password')=>`h.${Buffer.from(JSON.stringify({amr:[{method,timestamp:Math.floor(Date.now()/1000)-age}]})).toString('base64url')}.s`;
const req=({origin='https://app.zakaria.example',token=jwt(),body='{"confirm":"DELETE"}',method='POST'}={})=> {
  const headers={}; if(origin!==null)headers.Origin=origin;if(token!==null)headers.Authorization=`Bearer ${token}`;
  const init={method,headers}; if(method==='POST')init.body=body;
  return new Request('https://test.supabase.example/functions/v1/zakaria-account-delete',init);
};
const call=(instance=0,props={})=>handlers[instance](req(props));
const reset=()=>{counts.clear();activeUser=idA;authError=null;dbError=null;dbThrow=false;forcedResult=undefined;deletionError=null;authCalls=0;rpcCalls=0;deleteCalls=0;lastDeleted=null;lastRpcId=null;lastRpcName=null;};
try{
  eq(handlers.length,2,'two independent Edge instances registered');
  ok(handlers.every(fn=>typeof fn==='function'),'both handlers are executable');
  reset();let r=await call(0);eq(r.status,200,'first valid deletion accepted');
  eq(lastDeleted,idA,'only server-authenticated identity deleted');
  eq(lastRpcName,'reserve_account_deletion_attempt','exact RPC invoked');
  eq(lastRpcId,idA,'RPC identity from verified Auth user');
  eq(rpcCalls,1,'one reservation per real request');
  reset(); const results=[];
  for(let i=0;i<6;i++)results.push((await call(i%2)).status);
  ok(results.slice(0,5).every(status=>status===200),'five attempts permitted across two Edge instances');
  eq(results[5],429,'sixth attempt blocked by shared database');
  eq(deleteCalls,5,'denied attempt does not call deletion admin');
  eq(counts.get(idA),6,'count saturates at six in common database state');
  activeUser=idB; r=await call(1);eq(r.status,200,'second account has independent budget');
  eq(lastDeleted,idB,'second account deletion targets correct verified ID');
  reset(); dbError=true; r=await call(0);eq(r.status,503,'database error fails closed');
  eq(deleteCalls,0,'database error never deletes');
  eq(rpcCalls,1,'error still tries exactly one reservation');
  reset(); dbThrow=true;r=await call(1);eq(r.status,503,'thrown DB exception fails closed');
  eq(deleteCalls,0,'thrown DB exception cannot delete');
  for(const [value,label] of [[null,'null'],[0,'zero'],[-1,'negative'],['1','string'],[1.5,'fraction'],[{},'object']]){
    reset();forcedResult=value; r=await call(0);eq(r.status,503,`malformed ${label} RPC result blocked`);
  }
  reset();forcedResult=6;r=await call(0);eq(r.status,429,'denied saturation result still blocked');
  eq(deleteCalls,0,'saturated account never deleted');
  reset();r=await call(0,{body:'{"confirm":"no"}'});eq(r.status,400,'invalid confirmation still blocked');
  eq(rpcCalls,1,'wrong confirmation consumes shared reservation');
  reset();r=await call(0,{token:jwt(3600)});eq(r.status,403,'stale login still blocked');
  eq(rpcCalls,1,'stale login consumes shared reservation');
  reset();r=await call(0,{token:jwt(0,'token_refresh')});eq(r.status,403,'refresh-only token denied');
  reset();r=await call(0,{token:null});eq(r.status,401,'no bearer denied');
  eq(rpcCalls,0,'no bearer does not reach DB');
  reset();r=await call(0,{origin:'https://evil.example'});eq(r.status,403,'origin allowlist preserved');
  eq(rpcCalls,0,'unapproved Origin does not reach DB');
  reset();r=await call(0,{method:'OPTIONS',token:null});eq(r.status,204,'preflight safe without DB call');
  eq(rpcCalls,0,'preflight does not consume shared quota');
  reset();activeUser=null;r=await call(0);eq(r.status,401,'invalid Auth user blocked');
  eq(rpcCalls,0,'unauthenticated user cannot reserve quota');
  reset();delete env.SUPABASE_SERVICE_ROLE_KEY;r=await call(0);eq(r.status,503,'missing service secret fails closed');
  eq(rpcCalls,0,'missing secret cannot reserve');
  env.SUPABASE_SERVICE_ROLE_KEY='service';
  reset();r=await call(0,{origin:null});eq(r.status,200,'nonbrowser request must also consume shared quota');
  eq(rpcCalls,1,'server-to-server call is rate limited');
  reset();deletionError=Error('fail');r=await call(0);eq(r.status,500,'deletion failure not misreported as success');
  eq(deleteCalls,1,'admin delete attempted after successful reservation');
}finally{
  if(originalDeno===undefined)delete globalThis.Deno;else globalThis.Deno=originalDeno;
  delete globalThis.__v110Client;delete globalThis.__v110Origin;delete globalThis.__v110Guard;
}
console.log(`v110 shared account deletion limit checks passed: ${n}/${n}`);
console.log(`SUITE PASS: ${n}/${n}`);
