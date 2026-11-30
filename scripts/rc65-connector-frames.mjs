// RC65: connector-safe bounded frames. Independent of release manifest; never deploys.
import {createHash} from "node:crypto";
import {openSync,closeSync,fstatSync,readSync,lstatSync,constants} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
export const FRAME_BYTES=960,MAX_BATCH=8,MAX_FILE=20_000_000;
const digest=b=>createHash("sha256").update(b).digest("hex");
const check=(v,m)=>{if(!v)throw Error(m)};
const hex=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const exact=(v,keys)=>!!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export function describe(data){check(Buffer.isBuffer(data)&&data.length<=MAX_FILE,"File limit exceeded");return {format:"zakaria-frame-v1",bytes:data.length,sha256:digest(data),frames:Math.ceil(data.length/FRAME_BYTES)}}
function validDescriptor(d){return exact(d,["format","bytes","sha256","frames"])&&d.format==="zakaria-frame-v1"&&integer(d.bytes,0,MAX_FILE)&&hex(d.sha256)&&d.frames===Math.ceil(d.bytes/FRAME_BYTES)}
export function encodeBatch(data,offset,count){
 const d=describe(data);check(integer(offset,0,d.frames)&&integer(count,1,MAX_BATCH)&&offset+count<=d.frames,"Invalid batch range");
 return Array.from({length:count},(_,i)=>{const index=offset+i,b=data.subarray(index*FRAME_BYTES,(index+1)*FRAME_BYTES);return JSON.stringify({index,bytes:b.length,sha256:digest(b),base64:b.toString("base64")})});
}
export function decodeBatch(d,offset,count,lines){
 check(validDescriptor(d)&&integer(offset,0,d.frames)&&integer(count,1,MAX_BATCH)&&offset+count<=d.frames&&Array.isArray(lines)&&lines.length===count,"Invalid batch or missing frame");
 return Buffer.concat(lines.map((line,i)=>{
  check(typeof line==="string"&&line.length<=1500&&!/[\r\n]/.test(line),"Invalid or truncated frame");const f=JSON.parse(line),index=offset+i,size=Math.min(FRAME_BYTES,d.bytes-index*FRAME_BYTES);
  check(exact(f,["index","bytes","sha256","base64"])&&f.index===index&&f.bytes===size&&hex(f.sha256)&&typeof f.base64==="string"&&f.base64.length===Math.ceil(size/3)*4,"Invalid frame metadata");
  const b=Buffer.from(f.base64,"base64");check(b.length===size&&b.toString("base64")===f.base64&&digest(b)===f.sha256,"Frame checksum mismatch");return b;
 }));
}
export function assemble(d,batches){
 check(validDescriptor(d)&&Array.isArray(batches)&&batches.length===Math.ceil(d.frames/MAX_BATCH),"Invalid or incomplete batch collection");let offset=0;
 const parts=batches.map(lines=>{const n=Math.min(MAX_BATCH,d.frames-offset),b=decodeBatch(d,offset,n,lines);offset+=n;return b});
 const data=Buffer.concat(parts);check(data.length===d.bytes&&digest(data)===d.sha256,"Whole-file digest mismatch");return data;
}
function readBounded(path){check(lstatSync(path).isFile(),"Expected regular file");const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);try{const stat=fstatSync(fd);check(stat.isFile()&&stat.size<=MAX_FILE,"File limit exceeded");const data=Buffer.alloc(stat.size);let pos=0;while(pos<data.length){const n=readSync(fd,data,pos,data.length-pos,pos);check(n>0,"File changed while reading");pos+=n}const after=fstatSync(fd);check(after.size===stat.size&&after.mtimeMs===stat.mtimeMs&&after.ctimeMs===stat.ctimeMs,"File changed while reading");return data}finally{closeSync(fd)}}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [action,path,start,count,...extra]=process.argv.slice(2);check(path&&!extra.length,"Usage: describe file | emit file offset count");
 const data=readBounded(path);
 if(action==="describe"){check(start===undefined&&count===undefined,"Unexpected argument");console.log(JSON.stringify(describe(data)))}
 else if(action==="emit"){check(/^\d+$/.test(start??"")&&/^\d+$/.test(count??""),"Invalid batch arguments");for(const line of encodeBatch(data,Number(start),Number(count))){process.stdout.write(line+"\n");await new Promise(r=>setTimeout(r,150))}}
 else throw Error("Unknown action");
}
