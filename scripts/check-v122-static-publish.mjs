/**
 * Safe, read-only preflight for manual Netlify DRAFT preview publication.
 * Assesses the exact static PWA, not the full React/Groq application.
 * No network calls or hosting API operations take place in this program.
 */
import {createHash} from 'node:crypto';
import {readdir,readFile,lstat} from 'node:fs/promises';
import {resolve,join,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
export const PUBLIC_FILES=Object.freeze([
  '_headers','README.md','icons/icon-192.png','icons/icon-512.png',
  'index.html','manifest.webmanifest','release-fingerprints.json','sw.js',
]);
const root=fileURLToPath(new URL('../installable-website/',import.meta.url));
export function assessPublishContext(env={}) {
  const problems=[];
  if(env.GITHUB_EVENT_NAME!=='workflow_dispatch')problems.push('manual GitHub workflow_dispatch required');
  if(env.ZAKARIA_STATIC_DEPLOY_APPROVED!=='preview')problems.push('explicit preview-only approval required');
  if(!/^[a-f0-9-]{36}$/i.test(env.NETLIFY_SITE_ID||''))problems.push('Netlify site ID missing or malformed');
  if(typeof env.NETLIFY_AUTH_TOKEN!=='string'||env.NETLIFY_AUTH_TOKEN.length<16)problems.push('Netlify authentication missing');
  if(!/^[a-f0-9]{40}$/i.test(env.GITHUB_SHA||''))problems.push('exact Git revision missing');
  return problems;
}
export async function inspectPublicStaticDirectory(dir=root){
  const problems=[],seen=[];
  async function walk(at){
    const children=await readdir(at,{withFileTypes:true});
    for(const child of children){
      const file=join(at,child.name);
      const rel=relative(dir,file).split(sep).join('/');
      const st=await lstat(file);
      if(st.isSymbolicLink()){problems.push('symbolic link not permitted: '+rel);continue;}
      if(st.isDirectory()){await walk(file);continue;}
      if(!st.isFile()){problems.push('non-regular file not permitted: '+rel);continue;}
      seen.push(rel);
      if(st.size>256_000)problems.push('oversized file: '+rel);
    }
  }
  try{await walk(dir)}catch{problems.push('missing or unreadable static website folder');return problems;}
  const expected=new Set(PUBLIC_FILES);
  for(const file of seen)if(!expected.has(file))problems.push('unexpected file in publish directory: '+file);
  for(const file of expected)if(!seen.includes(file))problems.push('required static asset missing: '+file);
  if(problems.length)return problems;
  let fingerprints;
  try{fingerprints=JSON.parse(await readFile(join(dir,'release-fingerprints.json'),'utf8')).assets;}catch{return ['release fingerprints missing or malformed'];}
  const assetNames=['index.html','manifest.webmanifest','sw.js','icons/icon-192.png','icons/icon-512.png'];
  if(!fingerprints||Object.keys(fingerprints).sort().join('|')!==assetNames.slice().sort().join('|'))problems.push('release fingerprint list does not match reviewed public assets');
  for(const name of assetNames){
    const hash=createHash('sha256').update(await readFile(join(dir,name))).digest('hex');
    if(fingerprints?.[name]!==hash)problems.push('release SHA-256 mismatch: '+name);
  }
  const html=await readFile(join(dir,'index.html'),'utf8');
  if(!html.includes('No actual chat service is connected') || !html.includes('Not a working AI chat'))problems.push('offline-only AI disclosure missing');
  if((html.match(/<a[^>]*data-go=/g)||[]).length!==7)problems.push('seven main navigation links missing');
  if(/<script[^>]+src=["']https?:/i.test(html))problems.push('external JavaScript is not allowed in the preview');
  const headers=await readFile(join(dir,'_headers'),'utf8');
  for(const guard of ['Content-Security-Policy:','X-Robots-Tag: noindex','X-Content-Type-Options: nosniff','Permissions-Policy:'])if(!headers.includes(guard))problems.push('required hosting header missing: '+guard);
  return problems;
}
export async function runPreflight(env=process.env,dir=root){
  const problems=[...assessPublishContext(env),...await inspectPublicStaticDirectory(dir)];
  if(problems.length)throw Error('BLOCKED static preview publication: '+problems.join('; '));
  return {publicFiles:PUBLIC_FILES.length,releaseRevision:env.GITHUB_SHA,scope:'DRAFT ONLY, no React/AI'};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  runPreflight().then(r=>console.log('PASS: preview-only static PWA preflight; '+r.publicFiles+' public files; Git SHA '+r.releaseRevision+'. No deployment performed by preflight.')).catch(e=>{console.error(e.message);process.exitCode=2;});
}
