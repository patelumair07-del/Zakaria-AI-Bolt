/** Read-only check of a deployed *static preview*, not a live Zakaria AI or PWA install test. */
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export function normalizeStaticSiteUrl(raw) {
  if(typeof raw!=='string'||!raw)throw Error('Provide a real HTTPS website URL.');
  let url;
  try{url=new URL(raw);}catch{throw Error('Invalid URL.');}
  if(url.protocol!=='https:')throw Error('Only HTTPS hosted site URLs are accepted.');
  if(url.username||url.password||url.search||url.hash||url.port)throw Error('Do not include passwords, query strings, fragments or custom ports.');
  const banned=['localhost','127.0.0.1','0.0.0.0','::1'];
  if(banned.includes(url.hostname)||url.hostname.endsWith('.local')||url.hostname.endsWith('.internal'))throw Error('A real HTTPS public host is required.');
  if(url.pathname.endsWith('/index.html'))url.pathname=url.pathname.slice(0,-'index.html'.length);
  if(!url.pathname.endsWith('/'))url.pathname+='/';
  return url;
}

export async function checkHostedStatic(urlText,{get=fetch}={}) {
  const base=normalizeStaticSiteUrl(urlText);
  const paths=['index.html','manifest.webmanifest','sw.js','icons/icon-192.png','icons/icon-512.png'];
  const files=new Map();
  for(const p of paths){
    const url=new URL(p,base);
    const response=await get(url,{method:'GET',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(9000)});
    if(!response.ok)throw Error(`${p}: HTTP ${response.status}`);
    if(new URL(response.url).origin!==base.origin)throw Error(`${p}: unexpected response origin`);
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(bytes.byteLength>750_000)throw Error(`${p}: unexpected file size`);
    files.set(p,{bytes,headers:response.headers});
  }
  const decode=bytes=>new TextDecoder().decode(bytes);
  const html=decode(files.get('index.html').bytes);
  if(!html.includes('Installable Offline Website v132')||!html.includes('No actual chat service is connected'))throw Error('Hosted index is not the expected v132 offline edition.');
  const worker=decode(files.get('sw.js').bytes);
  if(!worker.includes('zakaria-static-offline-v132'))throw Error('Hosted service worker is not v132.');
  const manifest=JSON.parse(decode(files.get('manifest.webmanifest').bytes));
  if(manifest.scope!=='./'||manifest.display!=='standalone')throw Error('Hosted PWA manifest is unexpected.');
  const png=[137,80,78,71,13,10,26,10];
  for(const p of paths.slice(-2)){
    const bytes=files.get(p).bytes;
    if(png.some((byte,index)=>bytes[index]!==byte))throw Error(`${p} is not a valid PNG signature.`);
  }
  const headers=files.get('index.html').headers;
  const warnings=[];
  for(const [k,v] of [['x-content-type-options','nosniff'],['x-frame-options','DENY'],['referrer-policy','no-referrer']]){
    if((headers.get(k)||'').toLowerCase()!==v.toLowerCase())warnings.push(`HTTP header ${k} missing or differs from recommended value`);
  }
  const csp=headers.get('content-security-policy')||'';
  if(!csp.includes("frame-ancestors 'none'"))warnings.push('HTTP Content-Security-Policy frame-ancestors restriction missing');
  return {base:base.href,files:paths.length,warnings};
}
if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    const report=await checkHostedStatic(process.argv[2]);
    console.log('Hosted static v118 file check: PASS; checked',report.files,'public assets at',report.base);
    if(report.warnings.length)console.warn('Recommended host headers need review:\n'+report.warnings.join('\n'));
    console.log('Still required: actual browser service-worker activation, offline reload and Add to Home Screen testing. Not a live chatbot test.');
  }catch(error){console.error('Hosted static v118 file check: FAIL:',error.message);process.exitCode=1;}
}
