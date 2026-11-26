import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {packRelease,restoreRelease} from './rc63-release-transfer.mjs';
import {metadata,frame,restoreFile} from './rc65-framed-transfer.mjs';

test('RC63 to RC65 to RC63: complete large synthetic build, dropped-frame recovery and byte-exact verification',()=>{
 const root=mkdtempSync(join(tmpdir(),'rc65-integrated-'));
 try{
  const dist=join(root,'dist'),packed=join(root,'packed'),received=join(root,'received'),out=join(root,'out'),spool=join(root,'frames.jsonl');
  mkdirSync(join(dist,'assets'),{recursive:true});mkdirSync(received);
  const fixture={'index.html':Buffer.from('<script type="module" src="/assets/app.js"></script>'),'assets/app.js':Buffer.from('/*'+'x'.repeat(545530)+'*/'),'assets/icon.bin':randomBytes(13337),'assets/empty.bin':Buffer.alloc(0)};
  for(const [path,bytes] of Object.entries(fixture))writeFileSync(join(dist,path),bytes);
  const candidate='a'.repeat(40),receipt=packRelease(dist,packed,candidate);let frameCount=0;
  for(const name of readdirSync(packed)){
   const bytes=readFileSync(join(packed,name)),m=metadata(bytes),lines=Array.from({length:m.count},(_,i)=>frame(bytes,i)),dest=join(received,name);frameCount+=lines.length;
   if(name==='manifest.json'){
    writeFileSync(spool,lines.slice(1).join('\n'));assert.throws(()=>restoreFile(spool,dest,m.file),/Incomplete/);assert.equal(existsSync(dest),false);
   }
   writeFileSync(spool,[...lines].reverse().concat(lines[0]).join('\n')+'\n');assert.deepEqual(restoreFile(spool,dest,m.file),m);
  }
  assert.ok(frameCount>1900);assert.deepEqual(restoreRelease(received,out,candidate,receipt.manifestSha256),receipt);
  for(const [path,bytes] of Object.entries(fixture))assert.deepEqual(readFileSync(join(out,path)),bytes);
  assert.equal(receipt.productionApproval,false);
  assert.throws(()=>restoreRelease(received,join(root,'wrong'),'b'.repeat(40),receipt.manifestSha256));
  assert.equal(existsSync(join(root,'wrong')),false);
  console.log('Synthetic pipeline: '+receipt.bytes+' artifact bytes, '+receipt.chunks+' RC63 chunks, '+frameCount+' RC65 frames.');
 }finally{rmSync(root,{recursive:true,force:true})}
});
