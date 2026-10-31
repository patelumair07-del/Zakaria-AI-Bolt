/** Focused post-publish attestation fixtures. All HTTPS responses are simulated;
 * no remote Netlify deploy or real service-worker install is claimed. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {acceptDraftReceipt,validateFingerprintManifest,attestHostedDraft} from './check-v123-hosted-draft.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const sha='a'.repeat(40);
const url='https://ad123456--zakaria-ai-preview.netlify.app/';
const receipt={previewUrl:url,kind:'unlisted-public-HTTPS-draft',approvedForProduction:false,gitSha:sha};
const manifest=JSON.parse(await readFile(join(root,'installable-website/release-fingerprints.json'),'utf8'));
const workflow=await readFile(join(root,'.github/workflows/zakaria-ai-ci.yml'),'utf8');
const assets=Object.fromEntries(await Promise.all(Object.keys(manifest.assets).map(async name=>[name,await readFile(join(root,'installable-website',name))])));
const headers={
 'x-robots-tag':'noindex, nofollow',
 'x-content-type-options':'nosniff',
 'x-frame-options':'DENY',
 'referrer-policy':'no-referrer',
 'permissions-policy':'camera=(), microphone=(), geolocation=(), payment=()',
 'content-security-policy':"default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; worker-src 'self'; manifest-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
 'cache-control':'no-cache, must-revalidate'
};
const success=(uri,{body,headerChanges={},status=200,responseUrl}={})=>{
 const name=new URL(uri).pathname.slice(1);
 const data=body??assets[name];
 const r=new Response(data,{status,headers:{...headers,...headerChanges}});
 Object.defineProperty(r,'url',{value:responseUrl??uri});
 return r;
};
const makeGet=(options={})=>async (uri,fetchOptions)=>{
 assert.equal(fetchOptions.redirect,'error');
 assert.equal(fetchOptions.credentials,'omit');
 assert.equal(fetchOptions.cache,'no-store');
 assert.equal(fetchOptions.method,'GET');
 if(options.reject)throw Error('network unreachable');
 const name=new URL(uri).pathname.slice(1);
 return success(uri,{body:options.tamper===name?Buffer.from('tampered'):undefined,headerChanges:options.headerChanges||{},status:options.status||200,responseUrl:options.redirectUrl});
};
let count=0;
async function ok(label,fn){await fn();count++;console.log('PASS '+label);}
await ok('Netlify draft explicitly skips root React build',()=>assert.match(workflow,/netlify-cli@20 deploy --dir=installable-website --json --no-build/));
await ok('Netlify command cannot select production deployment',()=>{const line=workflow.split('\n').find(l=>l.includes('netlify-cli@20 deploy'));assert.ok(line);assert.doesNotMatch(line,/(?:^|\s)--prod(?:-if-unlocked)?(?:\s|$)/);});
await ok('postflight verifier executes before uploading any receipt artifact',()=>{const job=workflow.split('  static_draft_publish:')[1].split('  migrations:')[0];assert.ok(job.indexOf('node scripts/check-v123-hosted-draft.mjs')>job.indexOf('node scripts/check-v122-draft-receipt.mjs'));assert.ok(job.indexOf('node scripts/check-v123-hosted-draft.mjs')<job.indexOf('uses: actions/upload-artifact@v4'));});
await ok('sanitized approved draft receipt accepted',()=>assert.equal(acceptDraftReceipt(receipt,sha),url));
await ok('canonical five-asset fingerprint manifest accepted',()=>assert.equal(Object.keys(validateFingerprintManifest(manifest)).length,5));
await ok('the five exact published file hashes and required hosting headers pass',async()=>{
 const r=await attestHostedDraft(receipt,sha,{get:makeGet(),manifest});
 assert.equal(r.assetsVerified,5);assert.equal(r.requiredSecurityHeadersVerified,6);
 assert.equal(r.approvedForProduction,false);assert.equal(r.serviceWorkerOfflineReload,'not-tested-on-remote-host');
});
for(const invalid of [
 {...receipt,previewUrl:'https://zakaria-ai-preview.netlify.app/'},
 {...receipt,previewUrl:'http://ad123456--zakaria-ai-preview.netlify.app/'},
 {...receipt,previewUrl:'https://ad123456--zakaria-ai-preview.netlify.app.evil.com/'},
 {...receipt,previewUrl:'https://ad123456--zakaria-ai-preview.netlify.app/evil'},
 {...receipt,previewUrl:'https://ad123456--zakaria-ai-preview.netlify.app/?key=x'},
 {...receipt,previewUrl:'https://ad123456--zakaria-ai-preview.netlify.app:8443/'},
 {...receipt,kind:'production'},
 {...receipt,approvedForProduction:true},
 {...receipt,gitSha:'b'.repeat(40)},
 null,
]) await ok('unsafe or mismatched receipt is rejected',()=>assert.throws(()=>acceptDraftReceipt(invalid,sha)));
await ok('missing expected Git SHA is rejected',()=>assert.throws(()=>acceptDraftReceipt(receipt,'')));
for(const malformed of [
 {assets:{'index.html':'a'.repeat(64)}},
 {assets:{...manifest.assets,'secrets.env':'a'.repeat(64)}},
 {assets:{...manifest.assets,'sw.js':'nohash'}},
 {assets:null},
 {},
])await ok('invalid local canonical fingerprint manifest is rejected',()=>assert.throws(()=>validateFingerprintManifest(malformed)));
for(const name of ['index.html','sw.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png']){
 await ok('reject published changed bytes in '+name,async()=>await assert.rejects(()=>attestHostedDraft(receipt,sha,{get:makeGet({tamper:name}),manifest}),/SHA-256 mismatch/));
}
await ok('reject failed remote response',async()=>await assert.rejects(()=>attestHostedDraft(receipt,sha,{get:makeGet({status:404}),manifest}),/HTTP 404/));
await ok('reject network errors without accepting unverifiable content',async()=>await assert.rejects(()=>attestHostedDraft(receipt,sha,{get:makeGet({reject:true}),manifest}),/HTTPS request failed/));
await ok('reject cross-origin redirects',async()=>await assert.rejects(()=>attestHostedDraft(receipt,sha,{get:makeGet({redirectUrl:'https://evil.example/index.html'}),manifest}),/unexpected final URL/));
for(const [header,value] of [
 ['x-robots-tag','index, follow'],
 ['x-content-type-options',''],
 ['x-frame-options','SAMEORIGIN'],
 ['referrer-policy','unsafe-url'],
 ['permissions-policy','microphone=*'],
 ['content-security-policy',"default-src *"],
 ['cache-control','public, max-age=86400'],
])await ok('reject unsafe published '+header,async()=>await assert.rejects(()=>attestHostedDraft(receipt,sha,{get:makeGet({headerChanges:{[header]:value}}),manifest}),/header|cache-control/));
await ok('reject unexpected oversized remote body',async()=>await assert.rejects(()=>attestHostedDraft(receipt,sha,{get:async uri=>success(uri,{body:Buffer.alloc(300000)}) ,manifest}),/invalid asset size/));
console.log(`v123 hosted draft attestation fixtures: ${count}/${count} passed. SIMULATED remote responses; not a real Netlify deployment.`);
