/** Release safeguard. Detects secret-looking tokens, not a full security penetration test. */
import { readdirSync, lstatSync, realpathSync, openSync, fstatSync, readSync, closeSync, constants } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const signatures=[
  ['OpenAI secret token', /sk-(?:proj|svcacct)-[A-Za-z0-9_-]{16,}/],
  ['Groq secret token', /gsk_[A-Za-z0-9]{22,}/],
  ['Supabase service secret', /sb_secret_[A-Za-z0-9_-]{16,}/],
  ['Secret environment variable', /VITE_(?:GROQ|OPENAI|SUPABASE_SERVICE_ROLE)_(?:API_)?KEY\b/],
];
const forbiddenFiles=/(^|\/)(?:\.env(?:\.[^/]*)?|service-role\.json|credentials\.json|\.git)(?:\/|$)/i;
const FILE_LIMIT=15000000,TOTAL_LIMIT=100000000,ENTRY_LIMIT=3000;
function readBounded(path){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  try{const s=fstatSync(fd);if(!s.isFile()||s.size>FILE_LIMIT)throw Error('Invalid file or file exceeds scan limit');const b=Buffer.alloc(s.size+1);let n=0;while(n<b.length){const k=readSync(fd,b,n,b.length-n,n);if(!k)break;n+=k}const a=fstatSync(fd);if(n!==s.size||a.size!==s.size||a.mtimeMs!==s.mtimeMs||a.ctimeMs!==s.ctimeMs)throw Error('File changed during scan');return b.subarray(0,n)}finally{closeSync(fd)}
}
export function inspectBundle(dir) {
  dir=resolve(dir);if(!lstatSync(dir).isDirectory()||realpathSync(dir)!==dir)throw Error('Expected real build directory');
  const problems=[];let inspected=0,jsCount=0,total=0,entries=0,index=false;
  const walk=p=>{
    for(const ent of readdirSync(p,{withFileTypes:true})){
      if(++entries>ENTRY_LIMIT)throw Error('Bundle entry limit exceeded');
      const full=join(p,ent.name),path=relative(dir,full).replaceAll('\\','/');
      if(forbiddenFiles.test('/'+path)){problems.push('Forbidden entry: '+path);continue;}
      if(ent.isSymbolicLink()){problems.push('Symlink forbidden: '+path);continue;}
      if(ent.isDirectory()){walk(full);continue;}
      if(!ent.isFile()){problems.push('Unexpected entry: '+path);continue;}
      const size=lstatSync(full).size;total+=size;if(total>TOTAL_LIMIT)throw Error('Bundle total scan limit exceeded');
      if(size>FILE_LIMIT){problems.push('File exceeds scan limit: '+path);continue;}
      let data;try{data=readBounded(full)}catch{problems.push('Unreadable or changed file: '+path);continue;}
      if(data.length!==size){problems.push('Changed file: '+path);continue;}
      inspected++;if(path==='index.html'&&data.length)index=true;if(/\.(?:js|mjs|cjs)$/i.test(path)&&data.length)jsCount++;
      // Scan all regular files, including extensionless, SVG, text, and binary data, for ASCII signatures.
      const body=data.toString('latin1');
      for(const [label,pattern] of signatures){if(pattern.test(body))problems.push(label+' detected in '+path);}
    }
  };
  walk(dir);
  if(!index)problems.push('Missing or empty build index.html');
  if(!jsCount)problems.push('No compiled JavaScript bundle found');
  return {inspected,jsCount,problems};
}
const isMain=process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(isMain){
  const dir=process.argv[2]||join(dirname(fileURLToPath(import.meta.url)),'..','dist');
  try{const result=inspectBundle(dir);if(result.problems.length){for(const item of result.problems)console.error(item);process.exitCode=1;}else{console.log('Bundle credential-pattern audit passed. Checked '+result.inspected+' files.');}}
  catch(e){console.error(e instanceof Error?e.message:'Audit failed');process.exitCode=1;}
}
