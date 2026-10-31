/** v139 dependency-free checks: paid Groq canary is opt-in, project-pinned. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { paidStagingApprovalIssues } from './check-paid-staging-approval.mjs';
import { assessTechnicalStagingEvidence } from './check-technical-staging-evidence.mjs';
let count=0;
function check(name, fn) { fn(); count++; console.log(`PASS v139 ${count}: ${name}`); }
const ref='abcdefghijklmnopqrst';
const projectUrl=`https://${ref}.supabase.co/`;
const good={approved:'1',expectedProjectRef:ref,projectUrl};
const evidence={event:'workflow_dispatch',sha:'a'.repeat(40),url:'https://stage.example.org',app:'success',migrations:'success',staging:'success',paidCanaryApproved:'1',expectedProjectRef:ref,supabaseUrl:projectUrl};
const expectBlock=(overrides, key)=>assert.match(paidStagingApprovalIssues({...good,...overrides}).join(';'),key);
check('explicit one-run approval and exact project ref passes',()=>assert.deepEqual(paidStagingApprovalIssues(good),[]));
check('Supabase alternative host suffix accepted with same pinned ref',()=>assert.deepEqual(paidStagingApprovalIssues({...good,projectUrl:`https://${ref}.supabase.in/`}),[]));
check('missing paid approval blocks',()=>expectBlock({approved:undefined},/not explicitly approved/));
check('boolean true is NOT a valid opt-in value',()=>expectBlock({approved:true},/not explicitly approved/));
check('text true is NOT a valid opt-in value',()=>expectBlock({approved:'true'},/not explicitly approved/));
check('whitespace around approval is refused',()=>expectBlock({approved:' 1'},/not explicitly approved/));
check('missing expected project ref blocks',()=>expectBlock({expectedProjectRef:undefined},/reference missing/));
check('too-short project ref blocks',()=>expectBlock({expectedProjectRef:'abc'},/reference missing/));
check('uppercase project ref blocks',()=>expectBlock({expectedProjectRef:ref.toUpperCase()},/reference missing/));
check('an otherwise valid but different project is rejected',()=>expectBlock({expectedProjectRef:'z'.repeat(20)},/does not match/));
check('HTTP project URL refused',()=>expectBlock({projectUrl:projectUrl.replace('https:','http:')},/does not match/));
check('non-Supabase hostname refused',()=>expectBlock({projectUrl:'https://staging.example.com/'},/does not match/));
check('credentials in URL refused',()=>expectBlock({projectUrl:`https://user:pass@${ref}.supabase.co/`},/does not match/));
check('project URL with port refused',()=>expectBlock({projectUrl:`https://${ref}.supabase.co:444/`},/does not match/));
check('project URL with query refused',()=>expectBlock({projectUrl:`https://${ref}.supabase.co/?debug=1`},/does not match/));
check('project URL with hash refused',()=>expectBlock({projectUrl:`https://${ref}.supabase.co/#token`},/does not match/));
check('project URL with a path refused',()=>expectBlock({projectUrl:`https://${ref}.supabase.co/functions/v1/`},/does not match/));
check('technical staging evidence only passes with explicit billable approval',()=>assert.deepEqual(assessTechnicalStagingEvidence(evidence),[]));
check('technical evidence rejects missing paid approval',()=>assert.ok(assessTechnicalStagingEvidence({...evidence,paidCanaryApproved:''}).length));
check('technical evidence rejects production/mismatched Supabase host',()=>assert.ok(assessTechnicalStagingEvidence({...evidence,supabaseUrl:`https://${'z'.repeat(20)}.supabase.co/`}).length));
const ci=readFileSync(new URL('../.github/workflows/zakaria-ai-ci.yml',import.meta.url),'utf8');
check('manual dispatch offers default-FALSE paid canary approval',()=>assert.match(ci,/approve_paid_canary:\s*\n\s*description:[^\n]*\n\s*required: false\s*\n\s*default: false\s*\n\s*type: boolean/));
check('paid provider step is conditional on explicit opt-in and expected project',()=>assert.match(ci,/name: Verify live staging Supabase-to-Groq integration[^\n]*\n\s*if: \$\{\{ inputs\.approve_paid_canary == true \}\}[\s\S]*?ZAKARIA_STAGING_EXPECTED_PROJECT_REF: \$\{\{ vars\.ZAKARIA_STAGING_EXPECTED_PROJECT_REF \}\}[\s\S]*?run: node scripts\/check-live-staging-provider\.mjs/));
check('technical evidence job cannot be green if paid test was skipped',()=>assert.match(ci,/technical_staging_evidence:[\s\S]*?if: \$\{\{ always\(\) && github\.event_name == 'workflow_dispatch' && inputs\.staging_url != '' && inputs\.approve_paid_canary == true \}\}/));
check('CLI fails BEFORE network when project is not pinned/approved',()=>{
 const p=spawnSync(process.execPath,[new URL('./check-live-staging-provider.mjs',import.meta.url).pathname],{
   env:{PATH:process.env.PATH,ZAKARIA_STAGING_SUPABASE_URL:projectUrl,ZAKARIA_STAGING_PUBLIC_KEY:'sb_publishable_'+'x'.repeat(30)},timeout:4000,encoding:'utf8'});
 assert.equal(p.status,2);assert.match(p.stderr,/BLOCKED.*not explicitly approved/);assert.doesNotMatch(p.stderr,/sb_publishable|https:\/\//);
});
console.log(`v139 explicit paid canary gating: ${count}/${count} passed; ZERO live requests were made.`);
