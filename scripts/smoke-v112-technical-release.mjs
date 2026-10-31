import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeBuildInfo, writeBuildInfo } from './emit-build-info.mjs';
import { inspectDeployedRevision, checkStagingBuildRevision } from './check-staging-build-revision.mjs';
import { assessTechnicalStagingEvidence } from './check-technical-staging-evidence.mjs';

let count = 0;
async function check(label, fn) { await fn(); count++; console.log('PASS',label); }
const sha = 'a'.repeat(40), otherSha = 'b'.repeat(40), url = 'https://stage.example.org';
const goodInfo = { schema: 1, application: 'zakaria-ai', commit: sha, provenance: 'github' };
const env = { event:'workflow_dispatch', url, sha, app:'success', migrations:'success', staging:'success', paidCanaryApproved:'1', expectedProjectRef:'abcdefghijklmnopqrst', supabaseUrl:'https://abcdefghijklmnopqrst.supabase.co/' };
const headers = { 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store, max-age=0' };
const response = (data=goodInfo, options={}) => new Response(typeof data === 'string' ? data : JSON.stringify(data), { headers, ...options });
const calls=[];
const mock = async (requested, options) => {calls.push({requested,options});return response();};
await check('build emits local-unverified marker for non-CI builds', () => assert.deepEqual(makeBuildInfo({}),{schema:1,application:'zakaria-ai',commit:'local-unverified',provenance:'local-unverified'}));
for(const [key,source] of [['GITHUB_SHA','github'],['VERCEL_GIT_COMMIT_SHA','vercel'],['COMMIT_REF','netlify'],['CF_PAGES_COMMIT_SHA','cloudflare']]) {
  await check(`${key} is a valid deployment commit source`, () => assert.deepEqual(makeBuildInfo({[key]:sha}), {...goodInfo,provenance:source}));
}
await check('matching multi-provider SHAs are safe',()=>assert.equal(makeBuildInfo({GITHUB_SHA:sha,COMMIT_REF:sha}).commit,sha));
await check('commit case is canonicalized',()=>assert.equal(makeBuildInfo({GITHUB_SHA:sha.toUpperCase()}).commit,sha));
for (const value of ['','head','HEAD','deadbeef','g'.repeat(40),sha+'0',' '+sha]) {
  await check(`reject malformed SHA (${value.slice(0,8) || 'empty'})`,()=>{
    if(value==='') assert.equal(makeBuildInfo({GITHUB_SHA:value}).commit,'local-unverified');
    else assert.throws(()=>makeBuildInfo({GITHUB_SHA:value}),/malformed/);
  });
}
await check('reject conflicting provider SHAs',()=>assert.throws(()=>makeBuildInfo({GITHUB_SHA:sha,COMMIT_REF:otherSha}),/conflicting/));
await check('build-info written with no other environment contents',()=>{
  const dir=mkdtempSync(join(tmpdir(),'zakaria-build-metadata-'));
  try { const info=makeBuildInfo({GITHUB_SHA:sha,SECRET_KEY:'not-for-public'}); writeBuildInfo(info,dir); const file=readFileSync(join(dir,'public/build-info.json'),'utf8');assert.ok(file.includes(sha));assert.doesNotMatch(file,/SECRET_KEY|not-for-public/); }
  finally {rmSync(dir,{recursive:true,force:true});}
});
await check('accept matching deployed revision',()=>assert.deepEqual(inspectDeployedRevision(goodInfo,sha),[]));
await check('accept uppercase matching revision',()=>assert.deepEqual(inspectDeployedRevision({...goodInfo,commit:sha.toUpperCase()},sha),[]));
for(const [name,value] of [
  ['missing info',null],['wrong app',{...goodInfo,application:'some-other-app'}],['wrong schema',{...goodInfo,schema:2}],
  ['local-only',{...goodInfo,provenance:'local-unverified'}],['missing revision',{...goodInfo,commit:''}],
  ['stale revision',{...goodInfo,commit:otherSha}],['bad provenance',{...goodInfo,provenance:'unknown'}],
  ['unverified local',{...goodInfo,commit:'local-unverified'}],['array',[]]
]) await check(`reject ${name}`,()=>assert.ok(inspectDeployedRevision(value,sha).length));
await check('missing expected SHA fails',()=>assert.ok(inspectDeployedRevision(goodInfo,'').length));
await check('matching deployed HTTPS fetch passes',async()=>assert.equal(await checkStagingBuildRevision(url,sha,mock),true));
await check('revision fetch has no credentials or redirection',()=>{
 assert.equal(calls.length,1);assert.equal(calls[0].requested,url+'/build-info.json');
 assert.equal(calls[0].options.method,'GET');assert.equal(calls[0].options.credentials,'omit');
 assert.equal(calls[0].options.redirect,'error');assert.equal(calls[0].options.cache,'no-store');
 assert.equal(calls[0].options.headers.Accept,'application/json');
});
for(const invalid of ['http://stage.example.org','http://127.0.0.1:8888','https://localhost','https://stage.example.org/path','https://stage.example.org/?token=abc','https://user:secret@stage.example.org']) {
 await check('reject staging URL '+invalid.slice(0,30),async()=>await assert.rejects(checkStagingBuildRevision(invalid,sha,()=>{throw Error('must not network')}),/BLOCKED/));
}
await check('reject missing github revision before network',async()=>assert.rejects(checkStagingBuildRevision(url,'',()=>{throw Error('must not network')}),/BLOCKED/));
await check('reject 404 marker',async()=>assert.rejects(checkStagingBuildRevision(url,sha,async()=>new Response('no',{status:404,headers})),/missing, wrong MIME/));
await check('reject rewritten HTML marker',async()=>assert.rejects(checkStagingBuildRevision(url,sha,async()=>new Response('<html>',{headers:{...headers,'content-type':'text/html'}})),/missing, wrong MIME/));
await check('reject missing nosniff',async()=>assert.rejects(checkStagingBuildRevision(url,sha,async()=>new Response(JSON.stringify(goodInfo),{headers:{'content-type':'application/json','cache-control':'no-store'}})),/unsafe response headers/));
await check('reject missing no-store',async()=>assert.rejects(checkStagingBuildRevision(url,sha,async()=>new Response(JSON.stringify(goodInfo),{headers:{'content-type':'application/json','x-content-type-options':'nosniff'}})),/unsafe response headers/));
await check('reject oversized marker',async()=>assert.rejects(checkStagingBuildRevision(url,sha,async()=>response('x'.repeat(1200))),/oversized/));
await check('reject invalid JSON marker',async()=>assert.rejects(checkStagingBuildRevision(url,sha,async()=>response('not json')), /invalid JSON/));
await check('reject mismatched deployment',async()=>assert.rejects(checkStagingBuildRevision(url,sha,async()=>response({...goodInfo,commit:otherSha})),/does not match/));
await check('reject local-only deployment',async()=>assert.rejects(checkStagingBuildRevision(url,sha,async()=>response({...goodInfo,commit:'local-unverified',provenance:'local-unverified'})),/local-only/));
await check('reject unavailable network',async()=>assert.rejects(checkStagingBuildRevision(url,sha,async()=>{throw Error('network') }),/cannot be reached/));
await check('all successful jobs produce technical staging preflight evidence',()=>assert.deepEqual(assessTechnicalStagingEvidence(env),[]));
for(const key of ['app','migrations','staging']) for (const result of ['failure','skipped','cancelled','']) {
 await check(`reject ${key}=${result||'missing'}`,()=>assert.ok(assessTechnicalStagingEvidence({...env,[key]:result}).length));
}
await check('reject pull request fake stage',()=>assert.ok(assessTechnicalStagingEvidence({...env,event:'pull_request'}).length));
await check('reject missing stage URL',()=>assert.ok(assessTechnicalStagingEvidence({...env,url:''}).length));
await check('reject malformed GitHub revision',()=>assert.ok(assessTechnicalStagingEvidence({...env,sha:'abc'}).length));
const ci=readFileSync(new URL('../.github/workflows/zakaria-ai-ci.yml',import.meta.url),'utf8');
const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
await check('staging job depends on app and database completion',()=>assert.match(ci,/  staging:[\s\S]*?needs: \[app, migrations\]/));
await check('staging revision check precedes browser and live model canary',()=>{
 assert.ok(ci.indexOf('run: node scripts/check-staging-build-revision.mjs')>ci.indexOf('run: node scripts/check-staging-release.mjs'));
 assert.ok(ci.indexOf('run: node scripts/check-staging-build-revision.mjs')<ci.indexOf('run: node scripts/smoke-staging-browser.mjs'));
 assert.ok(ci.indexOf('run: node scripts/check-staging-build-revision.mjs')<ci.indexOf('run: node scripts/check-live-staging-provider.mjs'));
});
await check('evidence job requires all three jobs and is optional dispatch only',()=>{
 assert.match(ci,/  technical_staging_evidence:[\s\S]*?needs: \[app, migrations, staging\]/);
 assert.match(ci,/if: \$\{\{ always\(\) && github\.event_name == 'workflow_dispatch' && inputs\.staging_url != '' && inputs\.approve_paid_canary == true \}\}/);
 assert.match(ci,/run: node scripts\/check-technical-staging-evidence\.mjs/);
});
await check('build includes revision marker before Vite',()=>{
 assert.equal(pkg.scripts.prebuild,'node scripts/emit-build-info.mjs');
 assert.match(readFileSync(new URL('./verify-release.mjs',import.meta.url),'utf8'),/Emit public deployment revision marker/);
});
await check('production dist audit requires build marker',()=>assert.match(readFileSync(new URL('./audit-production-dist.mjs',import.meta.url),'utf8'),/missing\/oversized public build revision marker/));
await check('manual verify:staging also requires deployed revision match',()=>assert.match(pkg.scripts['verify:staging'],/check-staging-release\.mjs && node scripts\/check-staging-build-revision\.mjs && node scripts\/check-browser-available/));
console.log(`v112 technical staging/revision checks passed: ${count}/${count}. No external staging or CI job was run.`);
