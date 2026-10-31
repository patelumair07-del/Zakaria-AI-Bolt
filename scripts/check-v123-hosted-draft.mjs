/**
 * Read-only post-deploy attestation for a *Netlify draft* static preview.
 * Unlike v122's CLI receipt parsing, this fetches the actual published bytes
 * and headers from the deployment-specific HTTPS host, then compares their
 * SHA-256 digests to the canonical local review manifest.
 *
 * This is NOT an Android install, real service-worker offline test, a React
 * app test, AI provider test, access control, or production approval.
 */
import {createHash} from 'node:crypto';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inspectDraftReceipt} from './check-v122-draft-receipt.mjs';

const projectRoot=fileURLToPath(new URL('../',import.meta.url));
const RECEIPT=join(projectRoot,'artifacts/v122-static-draft-receipt.json');
const FINGERPRINTS=join(projectRoot,'installable-website/release-fingerprints.json');
const PUBLIC_ASSETS=Object.freeze(['index.html','manifest.webmanifest','sw.js','icons/icon-192.png','icons/icon-512.png']);
const REQUIRED_HEADERS=Object.freeze([
 ['x-robots-tag', v=>v.toLowerCase().includes('noindex')],
 ['x-content-type-options', v=>v.toLowerCase()==='nosniff'],
 ['x-frame-options', v=>v.toLowerCase()==='deny'],
 ['referrer-policy', v=>v.toLowerCase()==='no-referrer'],
 ['permissions-policy', v=>['camera=()','microphone=()','geolocation=()'].every(x=>v.includes(x))],
 ['content-security-policy', v=>["default-src 'none'","frame-ancestors 'none'","connect-src 'self'"].every(x=>v.includes(x))],
]);

export function acceptDraftReceipt(receipt, expectedSha){
 if(!receipt || typeof receipt!=='object'||Array.isArray(receipt))throw Error('Missing sanitized Netlify draft receipt.');
 const validated=inspectDraftReceipt({deploy_url:receipt.previewUrl});
 const host=new URL(validated.previewUrl).hostname;
 // A deployment-specific host is mandatory. Exclude non-ASCII/ambiguous labels.
 if(!/^[a-z0-9]+--[a-z0-9]+(?:-[a-z0-9]+)*\.netlify\.app$/.test(host))throw Error('Unexpected Netlify draft hostname.');
 if(receipt.kind!==validated.kind || receipt.approvedForProduction!==false)throw Error('Receipt is not explicitly a draft-only preview.');
 if(!/^[a-f0-9]{40}$/i.test(expectedSha||'')||receipt.gitSha!==expectedSha)throw Error('Draft receipt does not match the running Git revision.');
 return validated.previewUrl;
}

export function validateFingerprintManifest(manifest){
 const fingerprints=manifest?.assets;
 if(!fingerprints||typeof fingerprints!=='object'||Array.isArray(fingerprints))throw Error('Canonical static fingerprints absent.');
 if(Object.keys(fingerprints).sort().join('|')!==[...PUBLIC_ASSETS].sort().join('|'))throw Error('Unexpected asset fingerprint manifest.');
 for(const name of PUBLIC_ASSETS)if(!/^[a-f0-9]{64}$/.test(fingerprints[name]||''))throw Error('Missing or invalid SHA-256 fingerprint for '+name);
 return fingerprints;
}

async function readSmallAsset(response, name, limit=256_000){
 // Abort oversized streaming responses without downloading their whole body.
 const statedLength=Number(response.headers?.get?.('content-length')||0);
 if(statedLength>limit)throw Error(`Published ${name}: invalid asset size.`);
 if(!response.body?.getReader)throw Error(`Published ${name}: response body unavailable.`);
 const reader=response.body.getReader();
 const parts=[];let total=0;
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   total+=value.byteLength;
   if(total>limit){await reader.cancel();throw Error(`Published ${name}: invalid asset size.`);}
   parts.push(value);
  }
 }finally{reader.releaseLock();}
 if(total===0)throw Error(`Published ${name}: invalid asset size.`);
 return Buffer.concat(parts,total);
}

export async function attestHostedDraft(receipt, expectedSha, {get=fetch, manifest, timeoutMs=12000}={}){
 const origin=acceptDraftReceipt(receipt,expectedSha);
 const fingerprints=validateFingerprintManifest(manifest);
 const seen=new Map();
 for(const name of PUBLIC_ASSETS){
  const url=new URL('/'+name,origin);
  let response;
  try{
   response=await get(url.href,{method:'GET',redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(timeoutMs)});
  }catch{
   throw Error(`Published ${name}: HTTPS request failed (or redirected).`);
  }
  if(!response?.ok || response.status!==200)throw Error(`Published ${name}: HTTP ${response?.status??'unavailable'}.`);
  if(!response.url || response.url!==url.href)throw Error(`Published ${name}: unexpected final URL or redirect.`);
  const bytes=await readSmallAsset(response,name);
  const actual=createHash('sha256').update(bytes).digest('hex');
  if(actual!==fingerprints[name])throw Error(`Published ${name}: SHA-256 mismatch; old or changed deployment.`);
  seen.set(name,{bytes,headers:response.headers});
 }
 const html=new TextDecoder().decode(seen.get('index.html').bytes);
 if(!html.includes('No actual chat service is connected')||!html.includes('Not a working AI chat'))throw Error('Published website must clearly disclose that chat is not live.');
 if((html.match(/<a[^>]*data-go=/g)||[]).length!==7)throw Error('Published website must have exactly seven main navigation links.');
 const manifestData=JSON.parse(new TextDecoder().decode(seen.get('manifest.webmanifest').bytes));
 if(manifestData.display!=='standalone'||manifestData.scope!=='./')throw Error('Published PWA manifest has unexpected display/scope.');
 const headers=seen.get('index.html').headers;
 if(!headers || typeof headers.get!=='function')throw Error('Published site response headers unavailable.');
 for(const [key,guard] of REQUIRED_HEADERS){
  if(!guard(headers.get(key)||''))throw Error(`Published security header is missing or unsafe: ${key}.`);
 }
 for(const asset of ['index.html','sw.js','manifest.webmanifest']){
  const cache=seen.get(asset).headers.get('cache-control')||'';
  if(!/(?:^|[ ,])no-cache(?:$|[ ,])/i.test(cache))throw Error(`Published ${asset}: cache-control no-cache missing.`);
 }
 return {
  previewUrl:origin,
  gitSha:expectedSha,
  scope:'static-offline-only',
  assetsVerified:seen.size,
  assetsExactSha256:true,
  requiredSecurityHeadersVerified:REQUIRED_HEADERS.length,
  criticalCacheHeadersVerified:3,
  serviceWorkerOfflineReload:'not-tested-on-remote-host',
  fullReactAndAI:'not-tested',
  approvedForProduction:false,
 };
}

async function main(){
 const receipt=JSON.parse(await readFile(RECEIPT,'utf8'));
 const manifest=JSON.parse(await readFile(FINGERPRINTS,'utf8'));
 const revision=process.env.GITHUB_SHA;
 // CDN visibility can lag a successful publish; retry without ever weakening
 // the origin, byte or header checks. No secret values are logged.
 let result,lastError;
 for(let attempt=0;attempt<4;attempt++){
  try{result=await attestHostedDraft(receipt,revision,{manifest});break;}catch(e){lastError=e;if(attempt<3)await new Promise(r=>setTimeout(r,2500));}
 }
 if(!result)throw lastError;
 await mkdir(join(projectRoot,'artifacts'),{recursive:true});
 await writeFile(join(projectRoot,'artifacts/v123-static-draft-verification.json'),JSON.stringify({...result,verifiedAt:new Date().toISOString()},null,2)+'\n');
 console.log(`PASS: ${result.assetsVerified} real published HTTPS assets match canonical SHA-256; ${result.requiredSecurityHeadersVerified} header checks and ${result.criticalCacheHeadersVerified} cache checks passed. NOT live AI or remote offline test.`);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error('BLOCKED published draft attestation:',e.message);process.exitCode=2;});
