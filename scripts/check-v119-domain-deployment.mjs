/**
 * Read-only v119 custom-domain/HTTPS hosted PWA verifier.
 * It only performs GETs for five PUBLIC files, with no credentials or writes.
 * Compares downloaded bytes to this source release's SHA-256, not to a remote manifest
 * an attacker could have changed. Never provides domain ownership proof.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const expected=JSON.parse(readFileSync(join(root,'installable-website','release-fingerprints.json'),'utf8'));
const files=Object.keys(expected.assets);

export function normalizePublicPwaUrl(raw) {
 if(typeof raw!=='string'||!raw.trim())throw Error('An actual HTTPS domain or staging URL is required.');
 let u;try{u=new URL(raw)}catch{throw Error('Invalid website URL.');}
 if(u.protocol!=='https:')throw Error('HTTPS is required.');
 if(!u.hostname||u.username||u.password||u.search||u.hash||u.port)throw Error('Use a plain HTTPS website origin without credentials, query, fragment or custom port.');
 if(u.hostname==='localhost'||u.hostname==='0.0.0.0'||u.hostname==='::1'||u.hostname.startsWith('127.')||u.hostname.endsWith('.localhost')||u.hostname.endsWith('.local')||u.hostname.endsWith('.internal'))throw Error('A publicly hosted HTTPS domain is required.');
 if(/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)||u.hostname.startsWith('['))throw Error('A DNS hostname, not a numeric IP, is required.');
 if(u.pathname==='/'||u.pathname==='/index.html')u.pathname='/';
 else if(u.pathname.endsWith('/index.html'))u.pathname=u.pathname.slice(0,-'index.html'.length);
 else if(!u.pathname.endsWith('/'))u.pathname+='/';
 return u;
}

export function sha256(bytes){return createHash('sha256').update(bytes).digest('hex')}
export async function verifyPwaDomain(raw,{get=fetch,manifest=expected}={}){
 const site=normalizePublicPwaUrl(raw);
 const warnings=[];
 const results=[];
 for(const [name,hash] of Object.entries(manifest.assets)){
  if(!/^(index\.html|manifest\.webmanifest|sw\.js|icons\/icon-(192|512)\.png)$/.test(name))throw Error(`Refusing unexpected asset path: ${name}`);
  const u=new URL(name,site);
  const response=await get(u.href,{method:'GET',redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!response||!response.ok)throw Error(`${name}: unavailable (HTTP ${response?.status??'unknown'})`);
  if(response.url&&new URL(response.url).origin!==site.origin)throw Error(`${name}: unexpected redirect origin`);
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.byteLength===0||bytes.byteLength>850000)throw Error(`${name}: unexpected response size`);
  if(sha256(bytes)!==hash)throw Error(`${name}: SHA-256 differs from canonical v119 release (old or changed deployment)`);
  results.push(name);
  if(name==='index.html'){
   const policy=response.headers?.get?.('content-security-policy')||'';
   for(const [key,value] of [['x-content-type-options','nosniff'],['x-frame-options','DENY'],['referrer-policy','no-referrer'],['x-robots-tag','noindex, nofollow']]){
    if((response.headers?.get?.(key)||'').toLowerCase()!==value.toLowerCase())warnings.push(`${key} missing or differs from expected`);
   }
   if(!policy.includes("frame-ancestors 'none'"))warnings.push('CSP frame-ancestors restriction not verified');
  }
 }
 return {url:site.href,checked:results.length,allMatched:true,warnings};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  const value=process.argv[2];
  const result=await verifyPwaDomain(value);
  console.log(`PASS: ${result.checked} hosted PWA assets exactly match canonical v119 on ${result.url}`);
  if(result.warnings.length)console.warn('Host security-header warnings:\n'+result.warnings.map(x=>'- '+x).join('\n'));
  console.log('NOT checked: domain ownership, browser installation/offline reload, Supabase, Groq, native Android/iOS apps.');
 }catch(e){console.error('FAIL hosted-domain check:',e.message);process.exitCode=1;}
}
