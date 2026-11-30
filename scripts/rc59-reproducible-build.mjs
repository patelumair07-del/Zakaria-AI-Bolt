// RC59 compare two independently built, credential-audited application trees.
// This verifies byte reproducibility only; it never deploys or grants launch permission.
import {createHash} from "node:crypto";
import {readdirSync,readFileSync,lstatSync,realpathSync} from "node:fs";
import {join,relative,resolve,sep} from "node:path";
import assert from "node:assert/strict";
function inventory(root){
 const absolute=resolve(root);if(!lstatSync(absolute).isDirectory()||realpathSync(absolute)!==absolute)throw Error("Build root must be a real directory, not a symlink.");
 const files=[];let total=0;
 function walk(dir){
  for(const e of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
   const path=join(dir,e.name);if(e.isSymbolicLink())throw Error("Unexpected symlink in build.");
   if(e.isDirectory()){walk(path);continue}if(!e.isFile())throw Error("Unexpected build entry.");
   const size=lstatSync(path).size;total+=size;if(files.length>=1000||total>100000000)throw Error("Build inventory exceeds limits.");
   const bytes=readFileSync(path);if(bytes.length!==size)throw Error("Build file changed while reading.");
   files.push({path:relative(absolute,path).split(sep).join("/"),bytes:size,sha256:createHash("sha256").update(bytes).digest("hex")});
  }
 }
 walk(absolute);files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 if(!files.some(f=>f.path==="index.html"&&f.bytes>0)||!files.some(f=>/^assets\/[^/]+\.js$/.test(f.path)&&f.bytes>0))throw Error("Missing required application entry or JavaScript asset.");
 return files;
}
const [first,second,...extra]=process.argv.slice(2);
if(!first||!second||extra.length||realpathSync(first)===realpathSync(second))throw Error("Provide two distinct independently built directories.");
const a=inventory(first),b=inventory(second);
assert.deepEqual(a,b,"Build outputs differ; do not certify reproducibility.");
console.log(JSON.stringify({check:"byte-reproducibility-only",files:a.length,bytes:a.reduce((n,f)=>n+f.bytes,0),sha256:a,productionApproval:false}));
