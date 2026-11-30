/** Release safeguard. Detects secret-looking tokens, not a full security penetration test. */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
const signatures=[
  ['OpenAI secret token', /sk-(?:proj|svcacct)-[A-Za-z0-9_-]{16,}/],
  ['Groq secret token', /gsk_[A-Za-z0-9]{22,}/],
  ['Supabase service secret', /sb_secret_[A-Za-z0-9_-]{16,}/],
  ['Secret environment variable', /VITE_(?:GROQ|OPENAI|SUPABASE_SERVICE_ROLE)_(?:API_)?KEY\b/],
];
const forbiddenFiles=/(^|\/)(?:\.env(?:\.[^/]*)?|service-role\.json|credentials\.json)$/i;
export function inspectBundle(dir) {
  if(!existsSync(join(dir,'index.html')))throw new Error('Missing build index.html');
  const problems=[];let inspected=0,jsCount=0;
  const walk=p=>{
    for(const ent of readdirSync(p,{withFileTypes:true})){
      const full=join(p,ent.name),path=relative(dir,full).replaceAll('\\','/');
      if(ent.isDirectory()){walk(full);continue;}
      if(forbiddenFiles.test('/'+path)){problems.push('Forbidden file: '+path);continue;}
      if(!ent.isFile()||!/\.(?:js|html|css|json|map)$/i.test(ent.name))continue;
      if(statSync(full).size>15000000){problems.push('File exceeds scan limit: '+path);continue;}
      const body=readFileSync(full,'utf8');inspected++;if(path.endsWith('.js'))jsCount++;
      for(const [label,pattern] of signatures){if(pattern.test(body))problems.push(label+' detected in '+path);}
    }
  };
  walk(dir);
  if(!jsCount)problems.push('No compiled JavaScript bundle found');
  return {inspected,jsCount,problems};
}
const isMain=process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1];
if(isMain){
  const dir=process.argv[2]||join(dirname(fileURLToPath(import.meta.url)),'..','dist');
  try{const result=inspectBundle(dir);if(result.problems.length){for(const item of result.problems)console.error(item);process.exitCode=1;}else{console.log('Bundle credential-pattern audit passed. Checked '+result.inspected+' files.');}}
  catch(e){console.error(e instanceof Error?e.message:'Audit failed');process.exitCode=1;}
}
