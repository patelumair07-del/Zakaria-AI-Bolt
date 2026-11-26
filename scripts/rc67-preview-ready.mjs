// Validate that the expected local preview is serving the exact built index bytes.
import {readFileSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {request} from 'node:http';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const LIMIT=2_000_000;
const hash=b=>createHash('sha256').update(b).digest('hex');
const check=(v,m)=>{if(!v)throw Error(m)};
export function fetchIndex(port,timeout=1000){
 check(Number.isInteger(port)&&port>=1024&&port<=65535,'Invalid loopback port');
 return new Promise((yes,no)=>{const req=request({hostname:'127.0.0.1',port,path:'/',method:'GET',agent:false,headers:{'Accept-Encoding':'identity'}},res=>{if(res.statusCode!==200){res.destroy();no(Error('Unexpected preview HTTP status'));return}let n=0;const parts=[];res.on('data',b=>{n+=b.length;if(n>LIMIT){res.destroy(Error('Preview response too large'));return}parts.push(b)});res.on('error',no);res.on('end',()=>yes(Buffer.concat(parts)))});const timer=setTimeout(()=>req.destroy(Error('Preview request timed out')),timeout);req.once('close',()=>clearTimeout(timer));req.on('error',no);req.end()});
}
export async function verifyPreview(port,index,pid,{attempts=45,delay=1000,alive=p=>{try{process.kill(p,0);return true}catch{return false}}}={}){
 check(Number.isSafeInteger(pid)&&pid>1&&lstatSync(index).isFile()&&lstatSync(index).size>0&&lstatSync(index).size<=LIMIT,'Invalid expected preview index or PID');
 const expected=readFileSync(index);check(expected.length>0&&expected.length<=LIMIT,'Invalid expected preview index');
 let last;for(let i=0;i<attempts;i++){check(alive(pid),'Expected preview process stopped');try{const body=await fetchIndex(port);check(body.equals(expected),'Preview content mismatch');check(alive(pid),'Expected preview process stopped');return {port,indexSha256:hash(body),bytes:body.length,productionApproval:false}}catch(e){last=e;if(i+1<attempts)await new Promise(r=>setTimeout(r,delay))}}
 throw Error('Exact preview not verified: '+last?.message);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const [port,index,pid,...extra]=process.argv.slice(2);check(port&&index&&pid&&!extra.length,'Usage: port expected-index server-pid');console.log(JSON.stringify(await verifyPreview(Number(port),index,Number(pid))))}
