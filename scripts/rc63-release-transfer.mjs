// Bounded deterministic transport for already-built offline artifacts. Never deploys.
import {createHash} from "node:crypto";
import {readdirSync,readFileSync,lstatSync,realpathSync,mkdirSync,writeFileSync,existsSync,rmSync} from "node:fs";
import {resolve,join,relative,dirname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {inspectBundle} from "./audit-production-bundle.mjs";
const CHUNK=6000,MAX_BYTES=20_000_000,MAX_FILES=1000,MAX_CHUNKS=5000;
const hash=(b,alg="sha256")=>createHash(alg).update(b).digest("hex");
const check=(v,msg)=>{if(!v)throw Error(msg)};
const sha=s=>typeof s==="string"&&/^[a-f0-9]{40}$/.test(s);
const digest=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const safe=p=>typeof p==="string"&&p.length<=200&&(p===".vite"||p===".vite/manifest.json"||p.split("/").every(s=>/^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(s)&&s!=="."&&s!==".."));
const exact=(v,keys)=>!!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k));
function realDir(p){const r=resolve(p);check(lstatSync(r).isDirectory()&&realpathSync(r)===r,"Directory must be real, not a symlink.");return r}
function fresh(p){const r=resolve(p);check(!existsSync(r),"Output already exists.");realDir(dirname(r));return r}
function inventory(root){
 const files=[];let total=0;
 function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){
  const full=join(dir,e.name),path=relative(root,full).split(sep).join("/");
  check(safe(path),"Unsafe artifact path.");check(!e.isSymbolicLink(),"Symlink forbidden.");
  if(e.isDirectory()){walk(full);continue}
  check(e.isFile(),"Unexpected artifact entry.");
  const size=lstatSync(full).size;total+=size;check(files.length<MAX_FILES&&total<=MAX_BYTES,"Artifact limits exceeded.");
  const data=readFileSync(full);check(data.length===size,"Artifact changed while reading.");
  files.push({path,data});
 }}
 walk(root);files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);return files;
}
const partName=i=>String(i).padStart(6,"0")+".part";
function audit(dir){const result=inspectBundle(dir);check(result.problems.length===0,"Bundle security pattern audit failed.");}
export function packRelease(root,output,candidate){
 check(sha(candidate),"Expected exact Git commit SHA.");root=realDir(root);output=fresh(output);
 check(!output.startsWith(root+sep),"Output must be outside the artifact root.");
 const files=inventory(root);audit(root);check(files.some(f=>f.path==="index.html"&&f.data.length>0)&&files.some(f=>/^assets\/[^/]+\.js$/.test(f.path)&&f.data.length>0),"Missing nonempty application entries.");let index=0,total=0;
 const parts=[],entries=files.map(({path,data})=>{
  const chunks=[];total+=data.length;
  for(let start=0;start<data.length;start+=CHUNK){
   const bytes=data.subarray(start,start+CHUNK);check(index<MAX_CHUNKS,"Chunk limit exceeded.");
   const name=partName(index++);chunks.push({name,bytes:bytes.length,sha256:hash(bytes)});parts.push({name,data:bytes.toString("base64")});
  }
  return {path,bytes:data.length,sha256:hash(data),sha1:hash(data,"sha1"),chunks};
 });
 const manifest={format:"zakaria-release-transfer-v1",candidate,chunkBytes:CHUNK,files:entries,totalBytes:total};
 const raw=Buffer.from(JSON.stringify(manifest));check(raw.length<=2_000_000,"Manifest exceeds limit.");
 mkdirSync(output);try{for(const p of parts)writeFileSync(join(output,p.name),p.data,{flag:"wx"});writeFileSync(join(output,"manifest.json"),raw,{flag:"wx"});}catch(e){rmSync(output,{recursive:true,force:true});throw e;}
 return {candidate,manifestSha256:hash(raw),files:entries.length,chunks:parts.length,bytes:total,productionApproval:false};
}
export function restoreRelease(input,output,candidate,expected){
 check(sha(candidate)&&digest(expected),"Expected commit and trusted manifest digest required.");
 input=realDir(input);output=fresh(output);check(!output.startsWith(input+sep),"Output must be outside transfer root.");
 const mp=join(input,"manifest.json");check(lstatSync(mp).isFile()&&lstatSync(mp).size<=2_000_000,"Invalid manifest file.");
 const raw=readFileSync(mp);check(hash(raw)===expected,"Manifest digest mismatch.");
 const m=JSON.parse(raw);check(exact(m,["format","candidate","chunkBytes","files","totalBytes"])&&m.format==="zakaria-release-transfer-v1"&&m.candidate===candidate&&m.chunkBytes===CHUNK&&Array.isArray(m.files)&&m.files.length<=MAX_FILES&&Number.isSafeInteger(m.totalBytes)&&m.totalBytes>=0&&m.totalBytes<=MAX_BYTES,"Invalid transfer manifest.");
 const names=new Set(["manifest.json"]),paths=new Set(),files=[];let index=0,total=0,previous="";
 for(const f of m.files){
  check(exact(f,["path","bytes","sha256","sha1","chunks"])&&safe(f.path)&&f.path>previous&&Number.isSafeInteger(f.bytes)&&f.bytes>=0&&f.bytes<=MAX_BYTES&&digest(f.sha256)&&sha(f.sha1)&&Array.isArray(f.chunks)&&f.chunks.length===Math.ceil(f.bytes/CHUNK),"Invalid file entry.");previous=f.path;
  const segments=f.path.split("/");check(!segments.slice(0,-1).some((_,i)=>paths.has(segments.slice(0,i+1).join("/"))),"Conflicting file path.");paths.add(f.path);
  const buffers=[];let size=0;
  for(const c of f.chunks){
   check(index<MAX_CHUNKS&&exact(c,["name","bytes","sha256"])&&c.name===partName(index++)&&Number.isSafeInteger(c.bytes)&&c.bytes===Math.min(CHUNK,f.bytes-size)&&digest(c.sha256),"Invalid chunk entry.");
   names.add(c.name);const p=join(input,c.name),stat=lstatSync(p);check(stat.isFile()&&stat.size===Math.ceil(c.bytes/3)*4,"Chunk missing or truncated.");
   const encoded=readFileSync(p,"utf8"),b=Buffer.from(encoded,"base64");check(b.toString("base64")===encoded&&b.length===c.bytes&&hash(b)===c.sha256,"Chunk digest or encoding mismatch.");
   buffers.push(b);size+=b.length;
  }
  const data=Buffer.concat(buffers);total+=data.length;check(total<=MAX_BYTES&&data.length===f.bytes&&hash(data)===f.sha256&&hash(data,"sha1")===f.sha1,"Artifact digest mismatch.");files.push({path:f.path,data});
 }
 check(total===m.totalBytes&&readdirSync(input).length===names.size&&readdirSync(input).every(n=>names.has(n)),"Unexpected transfer files or byte total.");
 check(files.some(f=>f.path==="index.html"&&f.data.length>0)&&files.some(f=>/^assets\/[^/]+\.js$/.test(f.path)&&f.data.length>0),"Missing nonempty application entries.");
 mkdirSync(output);try{for(const f of files){const path=join(output,f.path);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,f.data,{flag:"wx"});}audit(output);}catch(e){rmSync(output,{recursive:true,force:true});throw e;}
 return {candidate,manifestSha256:expected,files:files.length,chunks:index,bytes:total,productionApproval:false};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [action,input,output,candidate,expected,...extra]=process.argv.slice(2);
 if(extra.length||!input||!output||!candidate||!["pack","restore"].includes(action)||(action==="pack"&&expected)||(action==="restore"&&!expected))throw Error("Usage: pack input output commit | restore input output commit manifest-sha256");
 console.log(JSON.stringify(action==="pack"?packRelease(input,output,candidate):restoreRelease(input,output,candidate,expected)));
}
