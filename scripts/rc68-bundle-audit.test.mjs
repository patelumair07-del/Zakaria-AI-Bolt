import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,symlinkSync,truncateSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {inspectBundle} from './audit-production-bundle.mjs';
function fixture(fn){const root=mkdtempSync(join(tmpdir(),'rc68-audit-'));try{const dist=join(root,'dist');mkdirSync(join(dist,'assets'),{recursive:true});writeFileSync(join(dist,'index.html'),'<html></html>');writeFileSync(join(dist,'assets/app.js'),'console.log("safe")');fn(root,dist)}finally{rmSync(root,{recursive:true,force:true})}}
const secret='gsk_'+'X'.repeat(30);
test('checks clean regular files, including nonstandard and binary extensions',()=>fixture((root,dist)=>{writeFileSync(join(dist,'assets/image.bin'),Buffer.from([0,255,1]));const r=inspectBundle(dist);assert.deepEqual(r.problems,[]);assert.equal(r.inspected,3)}));
test('detects secret patterns regardless of extension without revealing value',()=>fixture((root,dist)=>{for(const name of ['dump','image.svg','debug.txt','config.bin'])writeFileSync(join(dist,'assets',name),Buffer.concat([Buffer.from([255,0]),Buffer.from(secret)]));const p=inspectBundle(dist).problems;assert.equal(p.length,4);assert.ok(!p.join(' ').includes(secret))}));
test('rejects symlink files, symlink directories, root alias and forbidden directories',()=>fixture((root,dist)=>{const victim=join(root,'victim');mkdirSync(victim);writeFileSync(join(victim,'private'),secret);symlinkSync(victim,join(dist,'external'));symlinkSync(join(victim,'private'),join(dist,'alias'));mkdirSync(join(dist,'.env'));writeFileSync(join(dist,'.env','copy'),'x');mkdirSync(join(dist,'.git'));const p=inspectBundle(dist).problems;assert.equal(p.length,4);const alias=join(root,'alias');symlinkSync(dist,alias);assert.throws(()=>inspectBundle(alias),/real build/)}));
test('rejects empty app entries and files larger than bound',()=>fixture((root,dist)=>{writeFileSync(join(dist,'index.html'),'');writeFileSync(join(dist,'assets/app.js'),'');const huge=join(dist,'assets/huge');writeFileSync(huge,'');truncateSync(huge,15000001);const p=inspectBundle(dist).problems;assert.equal(p.length,3);assert.ok(p.some(x=>x.includes('scan limit')))}));
