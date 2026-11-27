import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,readdirSync,symlinkSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {randomBytes,createHash} from "node:crypto";
import {packRelease,restoreRelease} from "./rc63-release-transfer.mjs";
const candidate="a".repeat(40);
function fixture(fn){const root=mkdtempSync(join(tmpdir(),"zakaria-release-"));try{const dist=join(root,"dist");mkdirSync(join(dist,"assets"),{recursive:true});writeFileSync(join(dist,"index.html"),'<script type="module" src="/assets/app.js"></script>');writeFileSync(join(dist,"assets/app.js"),"/*"+"x".repeat(545530)+"*/");writeFileSync(join(dist,"assets/icon.bin"),randomBytes(13337));fn(root,dist)}finally{rmSync(root,{recursive:true,force:true})}}
test("large binary and JS chunk transfer, byte exact and deterministic",()=>fixture((root,dist)=>{
 const a=join(root,"a"),b=join(root,"b"),out=join(root,"restored");const p=packRelease(dist,a,candidate),q=packRelease(dist,b,candidate);assert.deepEqual(p,q);assert.ok(p.chunks>90);assert.equal(p.productionApproval,false);assert.deepEqual(restoreRelease(a,out,candidate,p.manifestSha256),p);
 for(const name of ["index.html","assets/app.js","assets/icon.bin"])assert.deepEqual(readFileSync(join(out,name)),readFileSync(join(dist,name)));
 assert.throws(()=>restoreRelease(a,out,candidate,p.manifestSha256),/already exists/);
}));
test("truncation, tampering, extra parts, wrong commit and untrusted manifest fail closed",()=>fixture((root,dist)=>{
 const a=join(root,"a"),p=packRelease(dist,a,candidate),out=join(root,"out"),part=join(a,"000000.part"),original=readFileSync(part);
 assert.throws(()=>restoreRelease(a,out,"b".repeat(40),p.manifestSha256),/manifest/);assert.throws(()=>restoreRelease(a,out,candidate,"0".repeat(64)),/digest/);
 writeFileSync(part,original.subarray(0,original.length-4));assert.throws(()=>restoreRelease(a,out,candidate,p.manifestSha256),/truncated/);writeFileSync(part,original);
 const altered=Buffer.from(original);altered[0]=altered[0]===65?66:65;writeFileSync(part,altered);assert.throws(()=>restoreRelease(a,out,candidate,p.manifestSha256),/digest/);writeFileSync(part,original);
 writeFileSync(join(a,"unexpected"),"x");assert.throws(()=>restoreRelease(a,out,candidate,p.manifestSha256),/Unexpected/);rmSync(join(a,"unexpected"));
 const m=JSON.parse(readFileSync(join(a,"manifest.json"),"utf8"));m.files[0].path="../escape";const raw=JSON.stringify(m);writeFileSync(join(a,"manifest.json"),raw);assert.throws(()=>restoreRelease(a,out,candidate,createHash("sha256").update(raw).digest("hex")),/Invalid file/);
 assert.ok(!readdirSync(root).includes("out"));
}));
test("symlinks and secret-shaped bundle data blocked",()=>fixture((root,dist)=>{
 symlinkSync(join(dist,"index.html"),join(dist,"alias.html"));assert.throws(()=>packRelease(dist,join(root,"a"),candidate),/Symlink/);rmSync(join(dist,"alias.html"));
 writeFileSync(join(dist,"assets/app.js"),"sb_"+"secret_"+"A".repeat(30));assert.throws(()=>packRelease(dist,join(root,"b"),candidate),/audit/);
}));

test("empty application and audit-failing restored output are not certified",()=>fixture((root,dist)=>{
 const entry=join(dist,"index.html"),empty=join(root,"empty");writeFileSync(entry,"");assert.throws(()=>packRelease(dist,empty,candidate),/audit/);assert.ok(!readdirSync(root).includes("empty"));
 writeFileSync(entry,"<html></html>");const a=join(root,"a"),p=packRelease(dist,a,candidate),manifest=JSON.parse(readFileSync(join(a,"manifest.json"),"utf8"));
 const file=manifest.files.find(f=>f.path==="index.html"),chunk=file.chunks[0];const secret=Buffer.from("sk-"+"proj-"+"A".repeat(24));const digest=(b,alg="sha256")=>createHash(alg).update(b).digest("hex");
 manifest.totalBytes+=secret.length-file.bytes;file.bytes=secret.length;file.sha256=digest(secret);file.sha1=digest(secret,"sha1");chunk.bytes=secret.length;chunk.sha256=digest(secret);writeFileSync(join(a,chunk.name),secret.toString("base64"));
 const raw=JSON.stringify(manifest);writeFileSync(join(a,"manifest.json"),raw);assert.throws(()=>restoreRelease(a,join(root,"out"),candidate,digest(raw)),/audit/);assert.ok(!readdirSync(root).includes("out"));assert.ok(p.files===3);
}));


test("Vite hidden build manifest is allowlisted without opening arbitrary hidden paths",()=>fixture((root,dist)=>{
 const vite=join(dist,".vite");mkdirSync(vite);
 const manifest=Buffer.from(JSON.stringify({"src/main.tsx":{file:"assets/app.js",isEntry:true}}));
 writeFileSync(join(vite,"manifest.json"),manifest);
 const packed=join(root,"packed"),receipt=packRelease(dist,packed,candidate),out=join(root,"restored");
 assert.deepEqual(restoreRelease(packed,out,candidate,receipt.manifestSha256),receipt);
 assert.deepEqual(readFileSync(join(out,".vite","manifest.json")),manifest);
 writeFileSync(join(dist,".env"),"not a publishable artifact");
 assert.throws(()=>packRelease(dist,join(root,"rejected"),candidate),/Unsafe artifact path/);
 assert.ok(!readdirSync(root).includes("rejected"));
}));
