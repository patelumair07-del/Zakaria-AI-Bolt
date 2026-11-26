import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {verifyPreview,fetchIndex} from './rc67-preview-ready.mjs';
async function fixture(handler,fn){const root=mkdtempSync(join(tmpdir(),'preview-')),index=join(root,'index.html'),body=Buffer.from('<html>exact candidate</html>');writeFileSync(index,body);const s=createServer(handler(body));await new Promise(r=>s.listen(0,'127.0.0.1',r));try{await fn(s.address().port,index,body)}finally{s.closeAllConnections();await new Promise(r=>s.close(r));rmSync(root,{recursive:true,force:true})}}
const opts={attempts:1,delay:0,alive:()=>true};
test('actual loopback HTTP exact response verified',()=>fixture(b=>(q,r)=>r.end(b),async(p,i,b)=>{const out=await verifyPreview(p,i,process.pid,opts);assert.equal(out.bytes,b.length);assert.equal(out.productionApproval,false)}));
test('wrong app, error and redirect rejected',async()=>{for(const status of [200,302,404])await fixture(()=> (q,r)=>{r.writeHead(status,{Location:'/elsewhere'});r.end('wrong app')},async(p,i)=>assert.rejects(verifyPreview(p,i,process.pid,opts),/mismatch|status/))});
test('stopped process and oversized or stalled response rejected',async()=>{await fixture(b=>(q,r)=>r.end(b),async(p,i)=>assert.rejects(verifyPreview(p,i,process.pid,{...opts,alive:()=>false}),/stopped/));await fixture(()=> (q,r)=>r.end(Buffer.alloc(2000001)),async(p)=>assert.rejects(fetchIndex(p),/too large/));await fixture(()=>()=>{},async(p)=>assert.rejects(fetchIndex(p,30),/timed out/));});
