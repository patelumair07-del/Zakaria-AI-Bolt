/** Independent dependency-free checks for technical-release truthfulness. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {CHECK_IDS, REMOTE_EVIDENCE_IDS, createReport, validateStagingOrigin, inspectRepository} from './check-v130-staging-readiness.mjs';
import {MAX_PWA_GATE_MS, classifyPwaResult} from './run-v130-real-pwa-gate.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
let count=0;const test=(name,fn)=>{fn();count++;console.log(`PASS ${name}`)};
const all=Object.fromEntries(CHECK_IDS.map(id=>[id,true]));
const none={};
const full=createReport(all,'2026-10-30T12:00:00.000Z');
const empty=createReport(none,'2026-10-30T12:00:00.000Z');
test('readiness uses only immutable enumerated checks',()=>assert.equal(CHECK_IDS.length,15));
test('external evidence uses enumerated review fields',()=>assert.equal(REMOTE_EVIDENCE_IDS.length,5));
test('report declares no production approval even with all local inputs',()=>assert.equal(full.production_launch_approved,false));
test('report says external evidence unverified even with forged true booleans',()=>assert.equal(full.external_live_evidence,'not_verified'));
test('remote evidence cannot be forged via snapshot',()=>assert.ok(full.checks.filter(c=>REMOTE_EVIDENCE_IDS.includes(c.id)).every(c=>c.status==='unverified')));
test('all local artifacts are clearly only presence',()=>assert.equal(full.local_artifact_present_count,9));
test('missing local artifacts remain blocked',()=>assert.equal(empty.local_artifact_present_count,0));
test('missing config remains blocked',()=>assert.ok(empty.technical_blockers.includes('https_staging_config')));
test('no raw secret keys in JSON report',()=>assert.doesNotMatch(JSON.stringify(full),/sk-[A-Za-z0-9]{16}|eyJhbGci|Bearer /));
test('unknown snapshot fields never enter output',()=>assert.doesNotMatch(JSON.stringify(createReport({...all,secret:'NEVER_OUTPUT_THIS'})),/NEVER_OUTPUT_THIS/));
test('readiness report schema pinned',()=>assert.equal(full.schema,'zakaria-v130-readiness-1'));
test('local provenance status is not production-success claim',()=>assert.equal(full.compiled_react,'files_detected_not_audited'));
test('unbuilt source never passes compiled check',()=>assert.equal(empty.compiled_react,'not_verified'));
for (const [label,value,expected] of [
 ['standard HTTPS root','https://staging.example.org/',true],
 ['missing URL',undefined,false], ['empty URL','',false],
 ['HTTP scheme','http://staging.example.org/',false],
 ['URL contains username','https://someone@staging.example.org/',false],
 ['URL contains password','https://x:y@staging.example.org/',false],
 ['URL contains query','https://staging.example.org/?x=secret',false],
 ['URL contains hash','https://staging.example.org/#private',false],
 ['URL contains port','https://staging.example.org:8443/',false],
 ['URL contains path','https://staging.example.org/app',false],
 ['localhost','https://localhost/',false],
 ['IPv4','https://127.0.0.1/',false],
 ['loopback IPv6','https://[::1]/',false],
 ['local suffix','https://staging.local/',false],
 ['trailing whitespace','https://staging.example.org/ ',false],
 ['leading whitespace',' https://staging.example.org/',false],
 ['embedded newline','https://staging.example.org/\n',false],
 ['text only','not a url',false],
 ['JavaScript protocol','javascript:alert(1)',false],
 ['too-long URL','https://'+'a'.repeat(2050)+'.org/',false],
])test('staging URL policy: '+label,()=>assert.equal(validateStagingOrigin(value),expected));
test('PWA gate has finite upper bound',()=>assert.ok(MAX_PWA_GATE_MS>1000&&MAX_PWA_GATE_MS<=120000));
test('actual 12/12 Chromium result passes',()=>assert.equal(classifyPwaResult({exitCode:0,output:'v121 real Chromium SW+CacheStorage offline verification: 12/12 passed.'}).status,'passed'));
test('zero exit without expected test log fails',()=>assert.equal(classifyPwaResult({exitCode:0,output:'all good'}).status,'failed'));
test('Chrome error page is blocked not green',()=>assert.equal(classifyPwaResult({exitCode:2,output:'chrome-error://chromewebdata/'}).status,'blocked'));
test('Chromium startup block is blocked not green',()=>assert.equal(classifyPwaResult({exitCode:2,output:'BLOCKED: Chrome/Chromium unavailable'}).status,'blocked'));
test('timeout is blocked even if previous output includes pass',()=>assert.equal(classifyPwaResult({exitCode:0,timedOut:true,output:'12/12 passed'}).status,'blocked'));
test('unknown nonzero error fails release',()=>assert.equal(classifyPwaResult({exitCode:1,output:'assertion failed'}).status,'failed'));
test('signal interruption fails release',()=>assert.equal(classifyPwaResult({exitCode:null,signal:'SIGTERM',output:''}).status,'failed'));
const snapshot=await inspectRepository(root);
assert.equal(typeof snapshot,'object');
count++;console.log('PASS real repository readiness probe executed');
const pkg=JSON.parse(await readFile(join(root,'package.json'),'utf8'));
for(const script of ['verify:v130-readiness','smoke:v130-truth','verify:v130-real-pwa-browser']){
 test(`npm ${script} is wired`,()=>assert.equal(typeof pkg.scripts[script],'string'));
}
const runner=await readFile(join(root,'scripts/verify-offline.mjs'),'utf8');
test('full offline test runner includes v130 regression',()=>assert.match(runner,/smoke-v130-launch-truth\.mjs/));
const ci=await readFile(join(root,'.github/workflows/zakaria-ai-ci.yml'),'utf8');
test('CI requires v130 regression',()=>assert.match(ci,/npm run smoke:v130-truth/));
test('CI uses bounded real PWA wrapper',()=>assert.match(ci,/npm run verify:v130-real-pwa-browser/));
test('CI cannot silently swallow blocked PWA gate',()=>assert.doesNotMatch(ci,/verify:v130-real-pwa-browser\s*\|\|\s*true/));
test('report-only CI step does not claim staging success',()=>assert.match(ci,/verify:v130-readiness -- --report-only/));
console.log(`v130 launch truth and PWA gate: ${count}/${count} passed.`);
