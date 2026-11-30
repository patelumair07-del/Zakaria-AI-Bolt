// Isolated compatibility rehearsal. Uses synthetic records only; never browser storage or production keys.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,rmSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {createHash,createCipheriv,createDecipheriv,pbkdf2Sync} from "node:crypto";
const root=resolve(dirname(fileURLToPath(import.meta.url)),".."),output=mkdtempSync(join(tmpdir(),"zakaria-vault-"));
const files=["src/features/rc32/vaultBackup.ts","src/features/rc32/legacyRecords.ts","src/features/rc35/portablePrayers.ts"];
let count=0;async function test(fn){await fn();count++}
try{
 const compiler=spawnSync(process.env.TSC_BIN||"tsc",["--strict","--target","ES2020","--module","commonjs","--skipLibCheck","--rootDir","src","--outDir",output,...files],{cwd:root,stdio:"inherit"});
 if(compiler.error)throw compiler.error;if(compiler.status!==0)throw Error("Vault module compilation failed.");
 const require=createRequire(join(output,"entry.cjs"));
 const v=require("./features/rc32/vaultBackup.js"),l=require("./features/rc32/legacyRecords.js"),p=require("./features/rc35/portablePrayers.js");
 const pass="Disposable-test-passphrase-2026";
 const data=Object.fromEntries(l.COURSES.map((id,i)=>["zakaria_revision_session_v1_"+id,JSON.stringify({version:1,done:[!!(i%2),false,true],mins:[15,30,45]})]));
 data.zakaria_dawah_prep_v1=JSON.stringify(l.blankDawah());
 data[p.PRAYER_KEY]=JSON.stringify({version:1,rows:[{mosque:"Disposable fixture",date:"2026-11-27",times:[["06:00","06:30"],["",""],["",""],["",""],["",""],["12:00","13:00"]]}],format:"12",favorite:"Disposable fixture"});
 function store(initial={}){const rows=new Map(Object.entries(initial));return {rows,getItem:k=>rows.get(k)??null,setItem:(k,x)=>rows.set(k,x),removeItem:k=>rows.delete(k)}}
 const encrypted=await v.encryptLocalBackup(data,pass),env=JSON.parse(encrypted);
 await test(async()=>{assert.equal(env.iterations,310000);assert.equal(v.parseVault(encrypted).salt.length,16);assert.equal(v.parseVault(encrypted).iv.length,12);assert.deepEqual(await v.decryptLocalBackup(encrypted,pass),data)});
 await test(async()=>{const again=JSON.parse(await v.encryptLocalBackup(data,pass));assert.notEqual(again.salt,env.salt);assert.notEqual(again.iv,env.iv)});
 await test(()=>assert.rejects(v.decryptLocalBackup(encrypted,"wrong-passphrase-test"),/Wrong passphrase/));
 await test(async()=>{const copy={...env},bytes=Buffer.from(copy.payload,"base64");bytes[0]^=1;copy.payload=bytes.toString("base64");await assert.rejects(v.decryptLocalBackup(JSON.stringify(copy),pass),/modified backup/)});
 for(const field of ["salt","iv","payload","iterations","kind","version","cipher","kdf"])await test(()=>{const copy={...env};delete copy[field];assert.throws(()=>v.parseVault(JSON.stringify(copy)))});
 for(let mask=0;mask<128;mask++)await test(()=>{
  const keys=Object.keys(data),initial=Object.fromEntries(keys.filter((_,i)=>mask&(1<<i)).map(k=>[k,data[k]])),s=store(initial);
  const result=v.restoreOnlyMissing(v.previewMissing(data,s),s);
  assert.equal(result.restored,keys.length-Object.keys(initial).length);assert.deepEqual(Object.fromEntries(s.rows),data);
 });
 for(const k of Object.keys(data))await test(()=>{
  const max=k===p.PRAYER_KEY?2000000:k==="zakaria_dawah_prep_v1"?2048:1024,over=" ".repeat(max+1),s=store({[k]:over});
  const preview=v.previewMissing({[k]:data[k]},s);assert.equal(preview[0].status,"blocked");assert.equal(preview[0].original,null);assert.equal(v.restoreOnlyMissing(preview,s).restored,0);assert.equal(s.getItem(k),over);
 });
 for(let failAt=1;failAt<=7;failAt++)await test(()=>{
  let writes=0;const s=store(),bad={...s,setItem:(k,x)=>{s.setItem(k,x);if(++writes===failAt)throw Error("injected")}};
  assert.throws(()=>v.restoreOnlyMissing(v.previewMissing(data,bad),bad),/rolled back/);assert.equal(s.rows.size,0);
 });
 await test(()=>{const s=store(data);assert.equal(Object.keys(v.collectBackupEntries(s,false)).length,6);assert.equal(Object.keys(v.collectBackupEntries(s,true)).length,7)});
 await test(()=>assert.throws(()=>v.createTransferReceipt("forged",1)));
 await test(()=>assert.throws(()=>v.parseVault(" ".repeat(4200001)),/exceeds/));
 // Independent Node crypto interoperability fixture, not an original RC31 archive.
 const aad=Buffer.from("zakaria-ai/personal-vault/v1"),plain=Buffer.from(JSON.stringify({kind:"zakaria-ai-local-data",version:1,exportedAt:"2026-11-24T00:00:00.000Z",entries:Object.fromEntries(Object.entries(data).map(([k,s])=>[k,JSON.parse(s)]))}));
 await test(async()=>{
  // Fixed salt/IV are deliberately restricted to this disposable deterministic test vector.
  const salt=Buffer.from(Array.from({length:16},(_,i)=>i)),iv=Buffer.from(Array.from({length:12},(_,i)=>i+16));
  const key=pbkdf2Sync(pass,salt,310000,32,"sha256"),cipher=createCipheriv("aes-256-gcm",key,iv);cipher.setAAD(aad);
  const payload=Buffer.concat([cipher.update(plain),cipher.final(),cipher.getAuthTag()]);
  const fixture={kind:"zakaria-ai-local-encrypted-vault",version:1,cipher:"AES-256-GCM",kdf:"PBKDF2-SHA256",iterations:310000,salt:salt.toString("base64"),iv:iv.toString("base64"),payload:payload.toString("base64")};
  assert.deepEqual(await v.decryptLocalBackup(JSON.stringify(fixture),pass),data);
 });
 await test(()=>{
  const key=pbkdf2Sync(pass,Buffer.from(env.salt,"base64"),310000,32,"sha256"),bytes=Buffer.from(env.payload,"base64"),decipher=createDecipheriv("aes-256-gcm",key,Buffer.from(env.iv,"base64"));
  decipher.setAAD(aad);decipher.setAuthTag(bytes.subarray(-16));const body=JSON.parse(Buffer.concat([decipher.update(bytes.subarray(0,-16)),decipher.final()]).toString("utf8"));
  assert.equal(body.kind,"zakaria-ai-local-data");assert.equal(body.version,1);assert.deepEqual(Object.fromEntries(Object.entries(body.entries).map(([k,x])=>[k,JSON.stringify(x)])),data);
 });
 for(const file of files){const bytes=readFileSync(join(root,file));console.log("SOURCE",createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex"),file)}
 console.log("PASS",count,"isolated vault and interoperability scenarios. Not a full application/browser test.");
}finally{rmSync(output,{recursive:true,force:true})}
