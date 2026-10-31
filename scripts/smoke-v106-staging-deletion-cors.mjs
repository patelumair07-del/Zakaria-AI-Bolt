import assert from 'node:assert/strict';
import { checkDeployedAccountDeletionOrigins } from './check-staging-account-delete-cors.mjs';
let passed = 0;
const test = async (name, fn) => { await fn(); passed++; console.log('PASS '+name); };
const website = 'https://staging.zakaria.example';
const project = 'https://abcdefghijklmnopqrst.supabase.co';
const key = 'sb_publishable_'+'a'.repeat(30);
const ok = (origin, status = 204) => new Response(null, {status, headers: origin ? {
  'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin',
} : {Vary: 'Origin'}});
const validFetch = async (url, options) => {
  assert.equal(url, project + '/functions/v1/zakaria-account-delete');
  assert.equal(options.method, 'OPTIONS');
  assert.equal(options.credentials, 'omit');
  assert.equal(options.redirect, 'error');
  assert.equal(options.cache, 'no-store');
  assert.equal(options.headers.apikey, key);
  assert.equal(options.headers['Access-Control-Request-Method'], 'POST');
  assert.equal('Authorization' in options.headers, false);
  return options.headers.Origin === website ? ok(website) : ok(null, 403);
};
await test('successful dual preflight with no POST or bearer', async () => {
  let sent = 0;
  assert.equal(await checkDeployedAccountDeletionOrigins(website,project,key,async (...args) => {sent++;return validFetch(...args)}),true);
  assert.equal(sent,2);
});
await test('blank website configuration blocks before fetch', async () => {
  let sent = 0;
  await assert.rejects(checkDeployedAccountDeletionOrigins('',project,key,()=>{sent++}),/BLOCKED/);
  assert.equal(sent,0);
});
await test('blank Supabase configuration blocks before fetch', async () => {
  await assert.rejects(checkDeployedAccountDeletionOrigins(website,'',key,()=>{throw Error('should not fetch')}),/BLOCKED/);
});
await test('non-Supabase host blocks before fetch', async () => {
  await assert.rejects(checkDeployedAccountDeletionOrigins(website,'https://evil.invalid',key,()=>{throw Error('should not fetch')}),/BLOCKED/);
});
await test('non-publishable key blocks before fetch', async () => {
  await assert.rejects(checkDeployedAccountDeletionOrigins(website,project,'private-key',()=>{throw Error('should not fetch')}),/BLOCKED/);
});
await test('trusted wildcard reflection rejected', () => assert.rejects(checkDeployedAccountDeletionOrigins(website,project,key,async()=>ok('*')),/FAIL/));
await test('trusted missing vary rejected', () => assert.rejects(checkDeployedAccountDeletionOrigins(website,project,key,async()=>new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':website,'Access-Control-Allow-Methods':'POST'}})),/FAIL/));
await test('trusted GET-only preflight rejected', () => assert.rejects(checkDeployedAccountDeletionOrigins(website,project,key,async()=>new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':website,'Access-Control-Allow-Methods':'GET','Vary':'Origin'}})),/FAIL/));
await test('wrong trusted status rejected', () => assert.rejects(checkDeployedAccountDeletionOrigins(website,project,key,async()=>ok(website,200)),/FAIL/));
await test('untrusted 200 rejected', () => assert.rejects(checkDeployedAccountDeletionOrigins(website,project,key,async(_,options)=>ok(options.headers.Origin === website?website:null,204)),/FAIL/));
await test('untrusted CORS echo rejected even if 403', () => assert.rejects(checkDeployedAccountDeletionOrigins(website,project,key,async(_,options)=>ok(options.headers.Origin,options.headers.Origin===website?204:403)),/FAIL/));
await test('untrusted wildcard CORS rejected even if 403', () => assert.rejects(checkDeployedAccountDeletionOrigins(website,project,key,async(_,options)=>ok(options.headers.Origin===website?website:'*',options.headers.Origin===website?204:403)),/FAIL/));
console.log(`\n${passed}/${passed} v106 staging account deletion preflight gate checks passed. No live endpoint contacted.`);
