import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspectBundle } from './audit-production-bundle.mjs';
function fixture(contents){
 const dir=mkdtempSync(join(tmpdir(),'zakaria-audit-'));
 mkdirSync(join(dir,'assets'));writeFileSync(join(dir,'index.html'),'<html></html>');writeFileSync(join(dir,'assets','app.js'),contents);
 return dir;
}
test('clean production bundle passes pattern audit',()=>{
 const dir=fixture('console.log("safe")');
 try{assert.deepEqual(inspectBundle(dir).problems,[])}finally{rmSync(dir,{recursive:true,force:true})}
});
test('secret pattern is rejected without echoing the credential',()=>{
 const dir=fixture('const secret="gsk_ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";');
 try{const problems=inspectBundle(dir).problems;assert.ok(problems.length>0);assert.ok(!problems.join(' ').includes('ABCDEFGHIJ'))}
 finally{rmSync(dir,{recursive:true,force:true})}
});
