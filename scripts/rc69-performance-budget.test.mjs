import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,symlinkSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {inspectPerformanceBudget} from './audit-performance-budget.mjs';

function fixture(fn){
 const root=mkdtempSync(join(tmpdir(),'rc69-budget-')),dist=join(root,'dist'),assets=join(dist,'assets');
 mkdirSync(join(dist,'.vite'),{recursive:true});mkdirSync(assets,{recursive:true});
 writeFileSync(join(dist,'index.html'),'<html></html>');
 writeFileSync(join(assets,'entry.js'),'e'.repeat(100));writeFileSync(join(assets,'vendor.js'),'v'.repeat(100));
 const manifest={'index.html':{file:'assets/entry.js',isEntry:true,imports:['vendor.js'],dynamicImports:[]},'vendor.js':{file:'assets/vendor.js'}};
 for(let i=0;i<8;i++){const key='route-'+i+'.js';manifest['src/'+key]={file:'assets/'+key};manifest['index.html'].dynamicImports.push('src/'+key);writeFileSync(join(assets,key),'r'.repeat(10))}
 writeFileSync(join(dist,'.vite','manifest.json'),JSON.stringify(manifest));
 try{fn({root,dist,assets,manifest,save:()=>writeFileSync(join(dist,'.vite','manifest.json'),JSON.stringify(manifest))})}finally{rmSync(root,{recursive:true,force:true})}
}

test('counts entry plus static imports, excluding deferred route chunks',()=>fixture(({dist})=>{const r=inspectPerformanceBudget(dist);assert.equal(r.initialBytes,200);assert.equal(r.dynamicChunks,8);assert.equal(r.maxInitialBytes,500000)}));
test('fails when initial static graph exceeds the budget',()=>fixture(({dist})=>assert.throws(()=>inspectPerformanceBudget(dist,{maxInitialBytes:199}),/budget/)));
test('fails when a static dependency is absent',()=>fixture(({dist,manifest,save})=>{manifest['index.html'].imports.push('missing.js');save();assert.throws(()=>inspectPerformanceBudget(dist),/Missing static/)}));
test('rejects path traversal and missing dynamic chunk files',()=>fixture(({dist,manifest,save})=>{manifest['src/route-0.js'].file='../outside.js';save();assert.throws(()=>inspectPerformanceBudget(dist),/Unsafe bundle path/)}));
test('requires a minimum number of deferred chunks',()=>fixture(({dist,manifest,save})=>{manifest['index.html'].dynamicImports.pop();save();assert.throws(()=>inspectPerformanceBudget(dist),/deferred chunks/)}));
test('rejects symlinked chunk files',()=>fixture(({dist,assets,manifest,save})=>{const real=join(assets,'real.js');writeFileSync(real,'x');unlinkSync(join(assets,'entry.js'));symlinkSync(real,join(assets,'entry.js'));assert.throws(()=>inspectPerformanceBudget(dist),/unsafe|Missing/)}));
