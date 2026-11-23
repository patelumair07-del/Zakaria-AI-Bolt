import {describe,it,expect} from 'vitest';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {inspectBundle} from '../../../scripts/audit-production-bundle.mjs';
describe('RC32 bundle security pattern guard',()=>{
 it('passes a clean minimal build',()=>{
  const dir=mkdtempSync(join(tmpdir(),'zakaria-audit-'));
  try{mkdirSync(join(dir,'assets'));writeFileSync(join(dir,'index.html'),'<html></html>');writeFileSync(join(dir,'assets','app.js'),'console.log("safe")');expect(inspectBundle(dir).problems).toEqual([])}
  finally{rmSync(dir,{recursive:true,force:true})}
 });
 it('rejects a representative secret token without printing it',()=>{
  const dir=mkdtempSync(join(tmpdir(),'zakaria-audit-'));
  try{mkdirSync(join(dir,'assets'));writeFileSync(join(dir,'index.html'),'<html></html>');writeFileSync(join(dir,'assets','app.js'),'const key="gsk_ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";');const result=inspectBundle(dir);expect(result.problems.length).toBeGreaterThan(0);expect(result.problems.join(' ')).not.toContain('ABCDEFGHIJ')}
  finally{rmSync(dir,{recursive:true,force:true})}
 });
});
