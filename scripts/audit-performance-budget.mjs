/** Enforces a real initial-JS budget from Vite's build manifest. */
import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const check=(value,message)=>{if(!value)throw new Error(message)};
const MAX_MANIFEST_BYTES=2_000_000;
const MAX_CHUNK_BYTES=15_000_000;
const MAX_ENTRIES=3000;

export function inspectPerformanceBudget(directory,{maxInitialBytes=500_000,minDynamicChunks=8}={}) {
  const root=resolve(directory),rootStat=lstatSync(root);
  check(rootStat.isDirectory()&&!rootStat.isSymbolicLink()&&realpathSync(root)===root,'Expected a real build directory');
  const manifestPath=join(root,'.vite','manifest.json'),manifestStat=lstatSync(manifestPath);
  check(manifestStat.isFile()&&!manifestStat.isSymbolicLink()&&manifestStat.size<=MAX_MANIFEST_BYTES,'Missing, unsafe or oversized Vite manifest');
  const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
  check(manifest&&typeof manifest==='object'&&!Array.isArray(manifest),'Invalid Vite manifest');
  const entries=Object.entries(manifest);
  check(entries.length>0&&entries.length<=MAX_ENTRIES,'Invalid manifest entry count');
  const entryPoints=entries.filter(([,value])=>value&&value.isEntry===true);
  check(entryPoints.length===1,'Expected exactly one application entry point');

  function fileSize(relativePath) {
    check(typeof relativePath==='string'&&relativePath.length>0&&!relativePath.startsWith('/')&&!relativePath.includes('\\')&&!relativePath.split('/').some(part=>!part||part==='.'||part==='..'),'Unsafe bundle path');
    const full=resolve(root,relativePath);
    check(full.startsWith(root+sep),'Bundle path escapes build directory');
    const stat=lstatSync(full);
    check(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=MAX_CHUNK_BYTES,'Missing, unsafe or oversized bundle chunk: '+relativePath);
    return stat.size;
  }

  const staticKeys=new Set();
  let initialBytes=0;
  function visitStatic(key) {
    if(staticKeys.has(key))return;
    const item=manifest[key];
    check(item&&typeof item.file==='string','Missing static manifest entry: '+key);
    staticKeys.add(key);
    initialBytes+=fileSize(item.file);
    for(const dependency of item.imports??[])visitStatic(dependency);
  }
  visitStatic(entryPoints[0][0]);

  const dynamicKeys=new Set();
  function validateDynamic(key,seen=new Set()) {
    if(seen.has(key))return;
    const item=manifest[key];
    check(item&&typeof item.file==='string','Missing dynamic manifest entry: '+key);
    seen.add(key);
    fileSize(item.file);
    for(const dependency of item.imports??[])validateDynamic(dependency,seen);
  }
  for(const key of staticKeys) {
    for(const dynamicKey of manifest[key].dynamicImports??[]) {
      dynamicKeys.add(dynamicKey);
      validateDynamic(dynamicKey);
    }
  }

  check(dynamicKeys.size>=minDynamicChunks,'Expected at least '+minDynamicChunks+' deferred chunks; found '+dynamicKeys.size);
  check(initialBytes<=maxInitialBytes,'Initial JavaScript graph is '+initialBytes+' bytes; budget is '+maxInitialBytes);
  return {entry:entryPoints[0][0],initialBytes,initialFiles:[...staticKeys].map(key=>({key,file:manifest[key].file})),dynamicChunks:dynamicKeys.size,maxInitialBytes};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {
    const result=inspectPerformanceBudget(process.argv[2]||'dist');
    console.log('Initial JavaScript budget passed: '+result.initialBytes+' bytes; '+result.dynamicChunks+' deferred chunks.');
  } catch(error) {
    console.error(error instanceof Error?error.message:'Performance audit failed');
    process.exitCode=1;
  }
}
