import assert from "node:assert/strict";
import {test} from "node:test";
import {createVaultClient,validateVaultRows,validateCloudEnvelope} from "../src/features/rc62/cloudVault.mjs";
const id="00000000-0000-4000-8000-000000000001",other="00000000-0000-4000-8000-000000000002";
const envelope={kind:"zakaria-ai-local-encrypted-vault",version:1,cipher:"AES-256-GCM",kdf:"PBKDF2-SHA256",iterations:310000,salt:"A".repeat(22)+"==",iv:"A".repeat(16),payload:"A".repeat(24)};
const row={id:other,user_id:id,slot:"primary",envelope};
const config={base:"https://xuibdmkeuuildziobylk.supabase.co",key:"sb_publishable_test",userId:id,token:"aaaa.bbbb.cccc",current:()=>true};
const read=async r=>r.json(),signal=()=>new AbortController().signal;
test("strict envelopes and ownership",()=>{
 assert.deepEqual(validateCloudEnvelope(envelope),envelope);assert.deepEqual(validateVaultRows([row],id),row);assert.equal(validateVaultRows([],id),null);
 for(const value of [null,{},[row,row],[{...row,user_id:other}],[{...row,slot:"secondary"}],[{...row,extra:1}]])assert.throws(()=>validateVaultRows(value,id));
 for(const patch of [{kind:"plaintext"},{version:2},{iterations:1},{payload:"x".repeat(500004)},{salt:"bad"},{extra:"secret"},{payload:"!"},{salt:"A".repeat(21)+"B=="},{payload:"A".repeat(21)+"B=="}])assert.throws(()=>validateCloudEnvelope({...envelope,...patch}));
});
test("create only, explicit owner, read-back, no overwrite or plaintext",async()=>{
 const calls=[];const replies=[[],[row],[row]];const client=createVaultClient(config,read,async(url,init)=>{calls.push({url,init});return new Response(JSON.stringify(replies.shift()))});
 assert.deepEqual(await client.create(envelope,signal()),row);assert.deepEqual(calls.map(c=>c.init.method),["GET","POST","GET"]);assert.equal(calls[1].url,config.base+"/rest/v1/zakaria_encrypted_vaults?select=id,user_id,slot,envelope");assert.deepEqual(JSON.parse(calls[1].init.body),{user_id:id,slot:"primary",envelope});assert.ok(calls.every(c=>c.url.startsWith(config.base+"/rest/v1/zakaria_encrypted_vaults?")&&c.init.credentials==="omit"&&c.init.redirect==="error"&&c.init.cache==="no-store"));
 let n=0;const existing=createVaultClient(config,read,async()=>{n++;return new Response(JSON.stringify([row]))});await assert.rejects(existing.create(envelope,signal()),/already exists/);assert.equal(n,1);
});
test("session changes, malformed response, conflict, invalid hosts and cancelled requests fail closed",async()=>{
 let current=true,n=0;const stale=createVaultClient({...config,current:()=>current},read,async()=>{n++;current=false;return new Response("[]")});await assert.rejects(stale.create(envelope,signal()),/session changed/);assert.equal(n,1);
 const bad=createVaultClient(config,read,async()=>new Response(JSON.stringify([{...row,user_id:other}])));await assert.rejects(bad.read(signal()),/ownership/);
 let calls=0;const conflict=createVaultClient(config,read,async()=>++calls===1?new Response("[]"):new Response(null,{status:409}));await assert.rejects(conflict.create(envelope,signal()),/already exists/);assert.equal(calls,2);
 const stopped=new AbortController();stopped.abort();await assert.rejects(conflict.read(stopped.signal));assert.equal(calls,2);
 for(const patch of [{base:"https://evil.test"},{key:"sb_secret_bad"},{token:"invalid"},{userId:"bad"}])assert.throws(()=>createVaultClient({...config,...patch},read));
});

test("no repeat write after uncertain creation or altered read-back",async()=>{
 const responses=[[],[row],[{...row,envelope:{...envelope,payload:"B".repeat(24)}}]],methods=[];
 const client=createVaultClient(config,read,async(_url,init)=>{methods.push(init.method);return new Response(JSON.stringify(responses.shift()))});
 await assert.rejects(client.create(envelope,signal()),/read-back/);assert.deepEqual(methods,["GET","POST","GET"]);
 const failed=createVaultClient(config,read,async(_url,init)=>{if(init.method==="POST")throw Error("lost response");return new Response("[]")});
 await assert.rejects(failed.create(envelope,signal()),/lost response/);
});
