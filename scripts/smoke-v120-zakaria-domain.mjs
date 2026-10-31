import { createHash as nodeCreateHash } from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateZakariaUrl,checkZakariaDomain,PREFERRED_DOMAIN} from './check-v120-zakaria-domain.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const dir=join(root,'installable-website');
const release=JSON.parse(readFileSync(join(dir,'release-fingerprints.json'),'utf8'));
const files=Object.keys(release.assets);
const headers=new Headers({'content-security-policy':"default-src 'none'; frame-ancestors 'none'",'x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer','x-robots-tag':'noindex, nofollow'});
let n=0;
function t(name,fn){fn();n++;console.log('PASS '+name)}
async function a(name,fn){await fn();n++;console.log('PASS '+name)}
const dns=async name=>{assert.equal(name,'zakaria.ai');return ['n1.example-dns.test','n2.example-dns.test']};
const get=async(u,opts)=>{assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.cache,'no-store');const key=files.find(p=>u.endsWith('/'+p));if(!key)throw Error('unexpected request');const content=readFileSync(join(dir,key));return {ok:true,status:200,url:u,headers,arrayBuffer:async()=>content}};
t('preferred domain is zakaria.ai',()=>assert.equal(PREFERRED_DOMAIN,'zakaria.ai'));
t('exact apex permitted',()=>assert.equal(validateZakariaUrl('https://zakaria.ai/'),'https://zakaria.ai/'));
t('apex index permitted',()=>assert.equal(validateZakariaUrl('https://zakaria.ai/index.html'),'https://zakaria.ai/'));
t('www permitted',()=>assert.equal(validateZakariaUrl('https://www.zakaria.ai/'),'https://www.zakaria.ai/'));
for(const u of ['','zakaria.ai','http://zakaria.ai','https://zakariaai.uk/','https://zakaria.ai.evil.com/','https://evil-zakaria.ai/','https://app.zakaria.ai/','https://www.zakaria.ai.example/','https://zakaria.ai:8443/','https://user:password@zakaria.ai/','https://zakaria.ai/?token=sensitive','https://zakaria.ai/#notes','https://zakaria.ai/admin/','https://zakaria.ai/%2e%2e/secrets','https://127.0.0.1/','file:///home/site/index.html','ftp://zakaria.ai/']){
 t('reject inappropriate domain URL: '+u,()=>assert.throws(()=>validateZakariaUrl(u)));
}
for(const f of files)t(`v120 ${f} fingerprint matches`,()=>{const {createHash}=requireHash();assert.equal(createHash('sha256').update(readFileSync(join(dir,f))).digest('hex'),release.assets[f])});
// Helper for the synchronous check above, isolated to avoid additional runtime dependencies.
function requireHash(){return {createHash: nodeCreateHash};}
// The import below is hoisted by ESM.
await a('DNS plus exact hosted assets verify with no user credentials',async()=>{const result=await checkZakariaDomain('https://zakaria.ai/',{dns,get});assert.equal(result.nameserverCount,2);assert.equal(result.checkedPublicAssets,5);assert.equal(result.exactReleaseMatch,true);assert.equal(result.domainOwnershipVerified,false);assert.equal(result.liveAIBackendVerified,false);assert.deepEqual(result.securityHeaderWarnings,[])});
await a('www is supported with same release',async()=>{const r=await checkZakariaDomain('https://www.zakaria.ai/',{dns,get});assert.equal(r.exactReleaseMatch,true)});
await a('DNS outage fails closed',async()=>await assert.rejects(()=>checkZakariaDomain('https://zakaria.ai/',{dns:async()=>{throw Object.assign(Error('dns failure'),{code:'ENOTFOUND'})},get}),/Could not verify domain DNS delegation/));
await a('empty NS list fails closed',async()=>await assert.rejects(()=>checkZakariaDomain('https://zakaria.ai/',{dns:async()=>[],get}),/No valid authoritative/));
await a('null NS entry fails closed',async()=>await assert.rejects(()=>checkZakariaDomain('https://zakaria.ai/',{dns:async()=>[null],get}),/No valid authoritative/));
await a('stale uploaded file fails closed',async()=>await assert.rejects(()=>checkZakariaDomain('https://zakaria.ai/',{dns,get:async (u,o)=>{const r=await get(u,o);if(u.endsWith('index.html'))r.arrayBuffer=async()=>Buffer.from('wrong version');return r}}),/SHA-256 differs/));
await a('missing hosted page fails closed',async()=>await assert.rejects(()=>checkZakariaDomain('https://zakaria.ai/',{dns,get:async(u,o)=>u.endsWith('index.html')?{status:404,ok:false}:get(u,o)}),/unavailable/));
await a('wrong-origin file redirect fails closed',async()=>await assert.rejects(()=>checkZakariaDomain('https://zakaria.ai/',{dns,get:async(u,o)=>{const r=await get(u,o);if(u.endsWith('/sw.js'))r.url='https://evil.example/sw.js';return r}}),/unexpected redirect/));
await a('security header absence produces warnings, not a false secure claim',async()=>{const r=await checkZakariaDomain('https://zakaria.ai/',{dns,get:async(u,o)=>{const q=await get(u,o);if(u.endsWith('index.html'))q.headers=new Headers();return q}});assert.ok(r.securityHeaderWarnings.length>=4)});
console.log(`v120 exact-domain verification: ${n}/${n} passed (fixtures, NOT live domain ownership).`);
