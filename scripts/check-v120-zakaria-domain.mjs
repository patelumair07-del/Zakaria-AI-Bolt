/** Verify configured zakaria.ai domain using read-only public DNS and HTTPS GETs.
 * This never registers a domain, proves ownership, deploys a site or accesses a private API.
 */
import { resolveNs } from 'node:dns/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyPwaDomain } from './check-v119-domain-deployment.mjs';

export const PREFERRED_DOMAIN = 'zakaria.ai';
export function validateZakariaUrl(input){
  if(typeof input!=='string'||!input.trim())throw Error('Explicit HTTPS domain URL required.');
  let parsed;try{parsed=new URL(input)}catch{throw Error('Invalid domain URL.');}
  if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.search||parsed.hash||parsed.port)throw Error('Only plain HTTPS URLs without credentials, ports, query or fragment are allowed.');
  if(![PREFERRED_DOMAIN,'www.'+PREFERRED_DOMAIN].includes(parsed.hostname))throw Error('This check is restricted to zakaria.ai and www.zakaria.ai.');
  if(parsed.pathname!=='/' && parsed.pathname!=='/index.html')throw Error('The website must be hosted at the domain root.');
  return `https://${parsed.hostname}/`;
}
export async function checkZakariaDomain(input,{dns=resolveNs,get=fetch}={}){
  const url=validateZakariaUrl(input);
  let nameservers;
  try{nameservers=await dns(PREFERRED_DOMAIN)}catch(e){throw Error('Could not verify domain DNS delegation: '+(e?.code||'unavailable'))}
  if(!Array.isArray(nameservers)||nameservers.length===0||nameservers.some(x=>typeof x!=='string'||!x.trim()))throw Error('No valid authoritative nameserver list was returned.');
  const hosted=await verifyPwaDomain(url,{get});
  return {
    requestedUrl:url,
    nameserverCount:nameservers.length,
    checkedPublicAssets:hosted.checked,
    exactReleaseMatch:hosted.allMatched,
    securityHeaderWarnings:hosted.warnings,
    domainOwnershipVerified:false,
    accountRegistrationVerified:false,
    liveAIBackendVerified:false,
    pwaInstallationVerified:false,
  };
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  const report=await checkZakariaDomain(process.argv[2]);
  console.log(JSON.stringify(report,null,2));
  console.log('Public DNS and deployed-byte verification only. This is NOT proof of registrar ownership, AI service deployment or phone installation.');
 }catch(e){console.error('FAIL zakaria.ai readiness:',e.message);process.exitCode=1}
}
