// Exact source snapshot verification, no network or deployment.
import {createHash} from 'node:crypto';
import {constants,openSync,fstatSync,readSync,closeSync,lstatSync,realpathSync,readdirSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const check=(v,m)=>{if(!v)throw Error(m)};
const sha=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s);
const hex=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const hash=(bytes,alg='sha256')=>createHash(alg).update(bytes).digest('hex');
const safe=p=>typeof p==='string'&&p.length>0&&p.length<=400&&p.split('/').every(x=>/^[A-Za-z0-9._-]+$/.test(x)&&x!=='.'&&x!=='..'&&x.toLowerCase()!=='.git');
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const MAX_FILE=20_000_000,MAX_TOTAL=100_000_000,MAX_FILES=3000;
function read(path,max){const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);try{const s=fstatSync(fd);check(s.isFile()&&s.size<=max,'Invalid input type or size');const b=Buffer.alloc(s.size+1);let n=0;while(n<b.length){const k=readSync(fd,b,n,b.length-n,n);if(!k)break;n+=k}const a=fstatSync(fd);check(n===s.size&&a.size===s.size&&a.mtimeMs===s.mtimeMs&&a.ctimeMs===s.ctimeMs&&a.mode===s.mode,'File changed during verification');return {data:b.subarray(0,n),mode:(s.mode&0o100)?'100755':'100644'}}finally{closeSync(fd)}}
export function verifySource(root,raw,candidate,pin){
 check(Buffer.isBuffer(raw)&&raw.length<=2_000_000&&sha(candidate)&&hex(pin)&&hash(raw)===pin,'Manifest digest or candidate invalid');
 const m=JSON.parse(raw.toString('utf8'));check(exact(m,['format','candidate','files'])&&m.format==='zakaria-source-v1'&&m.candidate===candidate&&Array.isArray(m.files)&&m.files.length>0&&m.files.length<=MAX_FILES,'Invalid source manifest');
 const expected=new Map(),dirs=new Set();let total=0,previous='';
 for(const f of m.files){check(exact(f,['path','sha','mode','size'])&&safe(f.path)&&f.path>previous&&sha(f.sha)&&['100644','100755'].includes(f.mode)&&Number.isSafeInteger(f.size)&&f.size>=0&&f.size<=MAX_FILE,'Invalid source entry');previous=f.path;total+=f.size;check(total<=MAX_TOTAL,'Source exceeds bound');const parts=f.path.split('/');for(let i=1;i<parts.length;i++){const d=parts.slice(0,i).join('/');check(!expected.has(d),'Conflicting source path');dirs.add(d)}check(!dirs.has(f.path),'Conflicting source path');expected.set(f.path,f)}
 const base=resolve(root);check(lstatSync(base).isDirectory()&&realpathSync(base)===base,'Source must be a real directory');let seen=0,actual=0;
 function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const full=join(dir,e.name),path=relative(base,full).split(sep).join('/');check(safe(path)&&!e.isSymbolicLink(),'Unsafe source entry: '+path);if(e.isDirectory()){check(dirs.has(path),'Unexpected directory: '+path);walk(full);continue}const f=expected.get(path);check(e.isFile()&&f,'Unexpected source file: '+path);const {data,mode}=read(full,f.size);check(data.length===f.size&&mode===f.mode,'Size or executable mode mismatch: '+path);check(hash(Buffer.concat([Buffer.from('blob '+data.length+'\0'),data]),'sha1')===f.sha,'Git blob mismatch: '+path);seen++;actual+=data.length;}}
 walk(base);check(seen===expected.size&&actual===total,'Missing source files');return {candidate,manifestSha256:pin,files:seen,bytes:actual,productionApproval:false};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const [root,manifest,candidate,pin,...extra]=process.argv.slice(2);check(root&&manifest&&candidate&&pin&&!extra.length,'Usage: source-dir manifest.json exact-commit trusted-manifest-sha256');console.log(JSON.stringify(verifySource(root,read(manifest,2_000_000).data,candidate,pin)))}
