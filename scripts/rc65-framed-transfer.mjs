import {createHash} from 'node:crypto';
import {openSync,closeSync,fstatSync,readSync,writeFileSync,linkSync,constants,mkdtempSync,rmSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const SIZE=384, LIMIT=2_000_000;
const hash=b=>createHash('sha256').update(b).digest('hex');
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const digest=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const integer=Number.isSafeInteger;
const keys=['v','file','bytes','index','count','data','sha256'];
export function metadata(bytes){
 check(Buffer.isBuffer(bytes)&&bytes.length<=LIMIT,'File exceeds bound');
 return {file:hash(bytes),bytes:bytes.length,count:Math.max(1,Math.ceil(bytes.length/SIZE))};
}
export function frame(bytes,index){
 const m=metadata(bytes);check(integer(index)&&index>=0&&index<m.count,'Invalid frame index');
 const b=bytes.subarray(index*SIZE,(index+1)*SIZE);
 return JSON.stringify({v:1,...m,index,data:b.toString('base64'),sha256:hash(b)});
}
export function decode(line,expected){
 check(typeof line==='string'&&line.length<=1024,'Invalid frame length');
 const f=JSON.parse(line);
 check(f&&typeof f==='object'&&!Array.isArray(f)&&Object.keys(f).length===keys.length&&keys.every(k=>Object.hasOwn(f,k)),'Invalid frame fields');
 check(digest(expected)&&f.v===1&&f.file===expected&&integer(f.bytes)&&f.bytes>=0&&f.bytes<=LIMIT&&f.count===Math.max(1,Math.ceil(f.bytes/SIZE))&&integer(f.index)&&f.index>=0&&f.index<f.count&&digest(f.sha256)&&typeof f.data==='string','Invalid frame metadata');
 const b=Buffer.from(f.data,'base64');
 check(b.toString('base64')===f.data&&b.length===Math.min(SIZE,f.bytes-f.index*SIZE)&&hash(b)===f.sha256,'Frame data mismatch');
 check(line===JSON.stringify({v:1,file:f.file,bytes:f.bytes,count:f.count,index:f.index,data:f.data,sha256:f.sha256}),'Noncanonical frame');
 return {f,b};
}
export function assemble(lines,expected){
 const parts=new Map();let meta;
 for(const line of lines){
  const {f,b}=decode(line,expected);
  if(!meta)meta=f;
  check(f.bytes===meta.bytes&&f.count===meta.count,'Inconsistent frames');
  if(parts.has(f.index))check(parts.get(f.index).equals(b),'Conflicting duplicate');
  else parts.set(f.index,b);
 }
 check(meta&&parts.size===meta.count,'Incomplete file');
 const bytes=Buffer.concat(Array.from({length:meta.count},(_,i)=>parts.get(i)));
 check(bytes.length===meta.bytes&&hash(bytes)===expected,'Final digest mismatch');
 return bytes;
}
function boundedRead(path,max){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const stat=fstatSync(fd);check(stat.isFile()&&stat.size<=max,'Input exceeds bound');const b=Buffer.alloc(stat.size+1);let n=0;while(n<b.length){const got=readSync(fd,b,n,b.length-n,n);if(!got)break;n+=got}const after=fstatSync(fd);check(n===stat.size&&after.size===stat.size&&after.mtimeMs===stat.mtimeMs&&after.ctimeMs===stat.ctimeMs,'Input changed');return b.subarray(0,n)}finally{closeSync(fd)}
}
export function restoreFile(input,output,expected){
 const data=boundedRead(input,9_000_000).toString('utf8');
 const lines=data.split('\n');if(lines.at(-1)==='')lines.pop();
 check(lines.length<=20_000,'Too many frames');
 const bytes=assemble(lines,expected),dest=resolve(output),tmp=mkdtempSync(join(dirname(dest),'.rc65-'));
 try{const path=join(tmp,'verified');writeFileSync(path,bytes,{flag:'wx',mode:0o600});linkSync(path,dest)}finally{rmSync(tmp,{recursive:true,force:true})}
 return metadata(bytes);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [action,input,arg,expected,...extra]=process.argv.slice(2);
 check(!extra.length&&input&&((action==='meta'&&!arg&&!expected)||(action==='frame'&&/^(0|[1-9][0-9]*)$/.test(arg??'')&&!expected)||(action==='restore'&&arg&&digest(expected))),'Usage: meta file | frame file index | restore frames.jsonl output trusted-sha256');
 if(action==='restore')console.log(JSON.stringify(restoreFile(input,arg,expected)));
 else {const bytes=boundedRead(input,LIMIT);console.log(action==='meta'?JSON.stringify(metadata(bytes)):frame(bytes,Number(arg)))}
}
