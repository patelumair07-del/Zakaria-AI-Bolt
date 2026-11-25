/**
 * Opt-in staging-only integration acceptance. Run only with two dedicated disposable
 * confirmed accounts; never with real students or real saved records.
 * Node 22+: node --experimental-strip-types scripts/staging-vault-isolation.mjs
 * No privileged or service-role keys are accepted, no JWTs/passwords are printed.
 * Required: ZAKARIA_TEST_SUPABASE_URL, ZAKARIA_TEST_PUBLISHABLE_KEY,
 * ZAKARIA_TEST_A_EMAIL, ZAKARIA_TEST_A_PASSWORD, ZAKARIA_TEST_B_EMAIL,
 * ZAKARIA_TEST_B_PASSWORD. Nothing runs without all six.
 */
import assert from 'node:assert/strict';
import {readBoundedJson} from '../src/zakaria-ai/provider/boundedJson.ts';
import {parseStagingSession} from '../src/features/rc49/authSession.mjs';
import {isExpectedDenial} from '../src/features/rc49/isolationEvidence.mjs';
import {randomBytes, pbkdf2Sync, createCipheriv} from 'node:crypto';
const names=['ZAKARIA_TEST_SUPABASE_URL','ZAKARIA_TEST_PUBLISHABLE_KEY','ZAKARIA_TEST_A_EMAIL','ZAKARIA_TEST_A_PASSWORD','ZAKARIA_TEST_B_EMAIL','ZAKARIA_TEST_B_PASSWORD'];
if(names.some(name=>!process.env[name]))throw Error('Missing required staging-only environment configuration; no live test was run.');
const env=process.env;
const url=env.ZAKARIA_TEST_SUPABASE_URL.replace(/\/$/,'');
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))throw Error('Unexpected Supabase project hostname.');
if(!/^sb_publishable_[A-Za-z0-9_-]+$/.test(env.ZAKARIA_TEST_PUBLISHABLE_KEY))throw Error('Use a publishable key, never a service-role or secret key.');
const projectRef=url.match(/^https:\/\/([^.]+)\./)?.[1];
if(projectRef!=='xuibdmkeuuildziobylk')throw Error('Refusing to run outside the known Zakaria AI staging project.');
const headers={apikey:env.ZAKARIA_TEST_PUBLISHABLE_KEY,'Content-Type':'application/json'};
const denial=isExpectedDenial;
async function request(path,token,method='GET',body=null,extra={}){
 const signal=AbortSignal.timeout(15000);
 const response=await fetch(url+path,{method,headers:{...headers,...(token?{Authorization:'Bearer '+token}:{}),...extra},body:body===null?undefined:JSON.stringify(body),signal,redirect:'error',cache:'no-store',credentials:'omit'});
 if(!response.ok||response.status===204){try{void response.body?.cancel().catch(()=>{})}catch{}return {ok:response.ok,status:response.status,data:null};}
 const data=await readBoundedJson(response,96000,signal);
 return {ok:response.ok,status:response.status,data};
}
async function login(email,password){
 const r=await request('/auth/v1/token?grant_type=password',null,'POST',{email,password});
 if(!r.ok)throw Error('Staging test account sign-in failed.');
 const parsed=parseStagingSession(r.data);
 return {token:parsed.token,id:r.data.user.id};
}
const a=await login(env.ZAKARIA_TEST_A_EMAIL,env.ZAKARIA_TEST_A_PASSWORD);
const b=await login(env.ZAKARIA_TEST_B_EMAIL,env.ZAKARIA_TEST_B_PASSWORD);
assert.notEqual(a.id,b.id,'Accounts must have different user IDs');
const table='/rest/v1/zakaria_encrypted_vaults';
const rowsQuery=table+'?select=id,user_id,slot&slot=eq.primary';
const beforeA=await request(rowsQuery,a.token);
const beforeB=await request(rowsQuery,b.token);
assert.ok(beforeA.ok&&beforeB.ok,'Cannot enumerate disposable test-vault slots');
assert.deepEqual(beforeA.data,[],'Use fresh test account A with no existing vault');
assert.deepEqual(beforeB.data,[],'Use fresh test account B with no existing vault');
const salt=randomBytes(16),iv=randomBytes(12),passphrase=randomBytes(24).toString('hex');
const derived=pbkdf2Sync(passphrase,salt,310000,32,'sha256');
const cipher=createCipheriv('aes-256-gcm',derived,iv);
const encrypted=Buffer.concat([cipher.update(JSON.stringify({test:'ephemeral-staging-isolation'}),'utf8'),cipher.final(),cipher.getAuthTag()]);
const envelope={kind:'zakaria-ai-local-encrypted-vault',version:1,cipher:'AES-256-GCM',kdf:'PBKDF2-SHA256',iterations:310000,salt:salt.toString('base64'),iv:iv.toString('base64'),payload:encrypted.toString('base64')};
// Attempt impersonation before the owner slot exists: avoid a unique-key false positive.
const forgedInsert=await request(table,b.token,'POST',{user_id:a.id,slot:'primary',envelope},{Prefer:'return=representation'});
assert.ok(denial(forgedInsert,'insert'),'B impersonation denial not established; service failures do not count.');
const afterForgery=await request(rowsQuery,a.token);
assert.ok(afterForgery.ok,'Owner read after attempted forgery failed');
assert.deepEqual(afterForgery.data,[],'B created a vault under A identity');
let rowId=null;
try{
 const created=await request(table,a.token,'POST',{user_id:a.id,slot:'primary',envelope},{Prefer:'return=representation'});
 assert.ok(created.ok&&Array.isArray(created.data)&&created.data.length===1,'Owner could not create test vault');
 rowId=created.data[0].id;
 const target=table+'?id=eq.'+encodeURIComponent(rowId)+'&select=id,user_id,slot,envelope';
 const ownerView=await request(target,a.token);assert.equal(ownerView.data?.length,1,'Owner must see test vault');
 assert.deepEqual(ownerView.data[0].envelope,envelope,'Owner vault must preserve original encrypted payload');
 const forbiddenRead=await request(target,b.token);
 assert.ok(denial(forbiddenRead),'B read denial not established.');
 const anonymousRead=await request(target,null);
 assert.ok(denial(anonymousRead,'anonymous-read'),'Anonymous read denial not established.');
 const tampered={...envelope,payload:Buffer.from('this-is-a-different-encrypted-payload-for-denial-check').toString('base64')};
 assert.ok(denial(await request(table+'?id=eq.'+encodeURIComponent(rowId),b.token,'PATCH',{envelope:tampered},{Prefer:'return=representation'})),'B update denial not established.');
 assert.ok(denial(await request(table+'?id=eq.'+encodeURIComponent(rowId),b.token,'DELETE',null,{Prefer:'return=representation'})),'B delete denial not established.');
 const ownerAfter=await request(target,a.token);
 assert.equal(ownerAfter.data?.length,1,'B deleted A vault');
 assert.deepEqual(ownerAfter.data[0].envelope,envelope,'B modified A encrypted payload');
 // Reverse direction: B also owns a separate record. A must not see or change it.
 const createdB=await request(table,b.token,'POST',{user_id:b.id,slot:'primary',envelope},{Prefer:'return=representation'});
 assert.ok(createdB.ok&&Array.isArray(createdB.data)&&createdB.data.length===1,'B could not create its own test vault');
 const bId=createdB.data[0].id;
 try{
  const bTarget=table+'?id=eq.'+encodeURIComponent(bId)+'&select=id,user_id,slot,envelope';
  const aReadB=await request(bTarget,a.token);
  assert.ok(denial(aReadB),'A read denial not established.');
  assert.ok(denial(await request(table+'?id=eq.'+encodeURIComponent(bId),a.token,'PATCH',{envelope:tampered},{Prefer:'return=representation'})),'A update denial not established.');
  assert.ok(denial(await request(table+'?id=eq.'+encodeURIComponent(bId),a.token,'DELETE',null,{Prefer:'return=representation'})),'A delete denial not established.');
  const bAfter=await request(bTarget,b.token);
  assert.equal(bAfter.data?.length,1,'A deleted B vault');
  assert.deepEqual(bAfter.data[0].envelope,envelope,'A modified B encrypted payload');
 }finally{
  const removedB=await request(table+'?id=eq.'+encodeURIComponent(bId),b.token,'DELETE',null,{Prefer:'return=representation'});
  if(!removedB.ok)throw Error('Staging B vault cleanup failed; inspect the disposable test user before retry.');
  const remainingB=await request(rowsQuery,b.token);assert.ok(remainingB.ok&&Array.isArray(remainingB.data)&&remainingB.data.length===0,'B cleanup not verified');
 }
 // Report only after cleanup and final positive account checks below.
}finally{
 if(rowId!==null){
  const removed=await request(table+'?id=eq.'+encodeURIComponent(rowId),a.token,'DELETE',null,{Prefer:'return=representation'});
  if(!removed.ok)throw Error('Staging A vault cleanup failed; remove disposable account A vault before retry.');
  const remainingA=await request(rowsQuery,a.token);assert.ok(remainingA.ok&&Array.isArray(remainingA.data)&&remainingA.data.length===0,'A cleanup not verified');
 }
}

console.log('PASS: disposable accounts passed bidirectional read/update/delete, B-to-A forged insert, anonymous read and cleanup checks.');
