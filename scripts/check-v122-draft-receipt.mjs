/** Read Netlify CLI deployment JSON and preserve only non-sensitive fields. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export function inspectDraftReceipt(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('No deployment result JSON.');
  const url=raw.deploy_url||raw.deployUrl||raw.url;
  let u;try{u=new URL(url)}catch{throw Error('Missing draft preview URL.');}
  if(u.protocol!=='https:'||!u.hostname.endsWith('.netlify.app')||u.hostname==='netlify.app'||u.port||u.search||u.hash||u.username||u.password||u.pathname!=='/')throw Error('Unexpected preview domain or non-HTTPS URL.');
  if(raw.is_production===true||raw.isProduction===true||raw.context==='production')throw Error('Production deploy is NOT approved.');
  if(!u.hostname.includes('--'))throw Error('A draft deploy URL must have a deploy-specific hostname, not a stable production site URL.');
  return {previewUrl:u.origin+'/',kind:'unlisted-public-HTTPS-draft',approvedForProduction:false};
}
async function main(){
  const filename=process.argv[2];if(!filename)throw Error('Netlify CLI JSON path required');
  const data=JSON.parse(await readFile(filename,'utf8'));
  const receipt={...inspectDraftReceipt(data),gitSha:process.env.GITHUB_SHA};
  if(!/^[a-f0-9]{40}$/i.test(receipt.gitSha||''))throw Error('Git commit SHA missing');
  await mkdir('artifacts',{recursive:true});
  await writeFile('artifacts/v122-static-draft-receipt.json',JSON.stringify(receipt,null,2)+'\n');
  console.log('PASS: draft deployment response verified. Review URL in the workflow artifact, no production/custom-domain release was performed.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error('BLOCKED draft receipt:',e.message);process.exitCode=2});
