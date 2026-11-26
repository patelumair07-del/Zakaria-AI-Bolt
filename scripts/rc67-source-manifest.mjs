// Create a pinned source manifest from an independently authenticated Git object database.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export function sourceManifest(repo,candidate){
 if(!/^[0-9a-f]{40}$/.test(candidate))throw Error('Exact commit required');
 const git=(args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',maxBuffer:2_000_000,env:{...process.env,GIT_NO_REPLACE_OBJECTS:'1'}});
 if(git(['rev-parse','--verify',candidate+'^{commit}']).trim()!==candidate)throw Error('Candidate not found');
 const raw=git(['ls-tree','-rlz',candidate]);const files=raw.split('\0').filter(Boolean).map(line=>{const m=/^(100644|100755) blob ([a-f0-9]{40}) +([0-9]+)\t([A-Za-z0-9._/-]+)$/.exec(line);if(!m||m[4].split('/').some(p=>!p||p==='.'||p==='..'||p.toLowerCase()==='.git'))throw Error('Unsupported Git tree entry');return {path:m[4],sha:m[2],mode:m[1],size:Number(m[3])}}).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 if(!files.length||files.length>3000||files.some(f=>!Number.isSafeInteger(f.size)||f.size>20_000_000||f.path.length>400)||files.reduce((s,f)=>s+f.size,0)>100_000_000)throw Error('Source inventory exceeds limits');
 return Buffer.from(JSON.stringify({format:'zakaria-source-v1',candidate,files}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const [repo,candidate,out,...extra]=process.argv.slice(2);if(!repo||!candidate||!out||extra.length)throw Error('Usage: trusted-git-repo exact-commit new-manifest.json');const raw=sourceManifest(repo,candidate);writeFileSync(out,raw,{flag:'wx',mode:0o600});console.log(JSON.stringify({candidate,manifestSha256:createHash('sha256').update(raw).digest('hex'),files:JSON.parse(raw).files.length,productionApproval:false}))}
