import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm, cp, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { assessPublishContext, inspectPublicStaticDirectory, runPreflight, PUBLIC_FILES } from './check-v122-static-publish.mjs';
import {inspectDraftReceipt} from './check-v122-draft-receipt.mjs';
const base=fileURLToPath(new URL('../',import.meta.url));
const workflow=await readFile(join(base,'.github/workflows/zakaria-ai-ci.yml'),'utf8');
const sample={GITHUB_EVENT_NAME:'workflow_dispatch', ZAKARIA_STATIC_DEPLOY_APPROVED:'preview',NETLIFY_SITE_ID:'12345678-1234-1234-1234-123456789abc', NETLIFY_AUTH_TOKEN:'sample-placeholder-never-a-real-token', GITHUB_SHA:'a'.repeat(40)};
let n=0;
function ok(name,fn){fn();console.log('PASS '+name);n++}
async function yes(name,fn){await fn();console.log('PASS '+name);n++}
ok('strict 8-file allowlist',()=>assert.equal(PUBLIC_FILES.length,8));
ok('preview context accepts explicit manual dispatch',()=>assert.deepEqual(assessPublishContext(sample),[]));
for(const [key,value] of [['GITHUB_EVENT_NAME','push'],['GITHUB_EVENT_NAME','pull_request'],['GITHUB_EVENT_NAME',null],['ZAKARIA_STATIC_DEPLOY_APPROVED','prod'],['ZAKARIA_STATIC_DEPLOY_APPROVED',null],['NETLIFY_SITE_ID',''],['NETLIFY_SITE_ID','evil'],['NETLIFY_SITE_ID',null],['NETLIFY_AUTH_TOKEN',''],['NETLIFY_AUTH_TOKEN','short'],['NETLIFY_AUTH_TOKEN',null],['GITHUB_SHA',''],['GITHUB_SHA','xyz'],['GITHUB_SHA',null]]){
 ok('reject unapproved context '+key+'='+value,()=>assert.ok(assessPublishContext({...sample,[key]:value}).length>0));
}
await yes('canonical current static asset directory passes strict fingerprint check',async()=>assert.deepEqual(await inspectPublicStaticDirectory(),[]));
await yes('approved context and public files complete the preflight without network or mutation',async()=>assert.equal((await runPreflight(sample)).publicFiles,8));
ok('CLI refuses missing credentials and approval',()=>{const r=spawnSync(process.execPath,['scripts/check-v122-static-publish.mjs'],{cwd:base,encoding:'utf8',timeout:3000,env:{...process.env,GITHUB_EVENT_NAME:'workflow_dispatch'}});assert.equal(r.status,2);assert.match(r.stderr,/BLOCKED static preview publication/);});
const d={deploy_url:'https://abcd1234--zakaria-preview.netlify.app/',is_production:false};
ok('accept HTTPS Netlify deploy-specific draft URL',()=>assert.equal(inspectDraftReceipt(d).approvedForProduction,false));
ok('receipt emits only public draft URL and approval status',()=>assert.deepEqual(Object.keys(inspectDraftReceipt(d)).sort(),['approvedForProduction','kind','previewUrl']));
for(const url of ['http://abc--zakaria.netlify.app/','https://zakaria.netlify.app/','https://evil.netlify.app.evil.com/','https://example.com/','https://abc--zakaria.netlify.app/admin','https://abc--zakaria.netlify.app/?token=x','https://abc--zakaria.netlify.app/#x','https://user:pass@abc--zakaria.netlify.app/','https://abc--zakaria.netlify.app:9443/','not-url']){
 ok('reject non-draft deploy receipt '+url,()=>assert.throws(()=>inspectDraftReceipt({deploy_url:url}),/Unexpected|Missing|draft/));
}
for(const info of [{...d,is_production:true},{...d,context:'production'},{...d,isProduction:true},null,[],{}]){
 ok('reject production, missing or malformed Netlify response',()=>assert.throws(()=>inspectDraftReceipt(info)));
}
ok('workflow has separate manual preview input',()=>assert.match(workflow,/publish_static_preview:\s*\n\s*description:/));
ok('preview publishing defaults off',()=>assert.match(workflow,/publish_static_preview:[\s\S]{0,300}default: false/));
ok('publish job depends on tested static_preview',()=>assert.match(workflow,/static_draft_publish:[\s\S]{0,170}needs: \[static_preview\]/));
ok('publishing opt-in condition restricts workflow_dispatch',()=>assert.match(workflow,/inputs\.publish_static_preview == true/));
ok('publish job uses dedicated environment',()=>assert.match(workflow,/environment: static-preview/));
ok('no React dist or Supabase code passed to Netlify draft',()=>assert.match(workflow,/deploy --dir=installable-website --json/));
ok('Netlify command does not request production publish',()=>{const command=workflow.split('\n').find(x=>x.includes('netlify-cli@20 deploy'));assert.ok(command);assert.doesNotMatch(command,/(?:^|\s)--prod(?:\s|$)/);});
ok('no credentials as Netlify command-line options',()=>{const command=workflow.split('\n').find(x=>x.includes('netlify-cli@20 deploy'));assert.doesNotMatch(command,/--auth|--token/);});
ok('Netlify credentials are GitHub secrets, not checked-in literals',()=>assert.match(workflow,/NETLIFY_AUTH_TOKEN: \$\{\{ secrets\.NETLIFY_AUTH_TOKEN \}\}/));
ok('receipt is separately checked before upload',()=>assert.match(workflow,/node scripts\/check-v122-draft-receipt\.mjs/));
ok('workflow uploads only the sanitized receipt and hosted-asset proof',()=>{assert.match(workflow,/artifacts\/v122-static-draft-receipt\.json/);assert.match(workflow,/artifacts\/v123-static-draft-verification\.json/);assert.doesNotMatch(workflow,/path:.*zakaria-netlify-draft\.json/);});
const temporary=await mkdtemp(join(tmpdir(),'zakaria-v122-publish-'));
try{
 await cp(join(base,'installable-website'),temporary,{recursive:true});
 await writeFile(join(temporary,'.env.local'),'fake-secret-pattern\n');
 await yes('reject stray private environment file before publication',async()=>assert.match((await inspectPublicStaticDirectory(temporary)).join(' | '),/unexpected file.*\.env\.local/));
 await rm(join(temporary,'.env.local'));
 await writeFile(join(temporary,'index.html'), 'replaced');
 await yes('reject tampered HTML release SHA-256 before publication',async()=>assert.match((await inspectPublicStaticDirectory(temporary)).join(' | '),/SHA-256 mismatch/));
 await cp(join(base,'installable-website','index.html'),join(temporary,'index.html'));
 await symlink(join(base,'installable-website','index.html'),join(temporary,'reflected-link.html'));
 await yes('reject symlink to avoid additional user-controlled publication',async()=>assert.match((await inspectPublicStaticDirectory(temporary)).join(' | '),/symbolic link/));
 await rm(join(temporary,'reflected-link.html'));
 await rm(join(temporary,'sw.js'));
 await yes('reject missing mandatory service worker',async()=>assert.match((await inspectPublicStaticDirectory(temporary)).join(' | '),/required static asset missing: sw\.js/));
}finally{await rm(temporary,{recursive:true,force:true});}
console.log(`v122 approved static Netlify draft deploy gates: ${n}/${n} passed (no remote deployment occurred).`);
