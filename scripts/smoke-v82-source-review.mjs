import assert from 'node:assert/strict';
import {checkSourceReference,formatPrivateSourceReview,SOURCE_REVIEW_STEPS} from '../src/features/source-review.ts';
import {readFileSync} from 'node:fs';
let passed=0;
function check(name,actual){assert.ok(actual,name);passed++;}
const valid=[['1:1',1,1],['2:255',2,255],['114:6',114,6],['Qur\'an 2:286',2,286],['QUR’AN 2:1',2,1]];
for(const [ref,surah,ayah] of valid){const item=checkSourceReference(ref);check(`${ref} valid range`,item.kind==='quran-reference'&&item.surah===surah&&item.ayah===ayah&&item.externalUrl===`https://quran.com/${surah}/${ayah}`);}
for(const ref of ['0:1','115:1','2:287','114:7','2:0','2:999','2:300','2:2560','1:8'])check(`${ref} invalid boundary`,checkSourceReference(ref).kind==='invalid-quran-reference');
for(const ref of ['','some text','Hadith in Sahih Muslim','2:255 and more','2:255 #extra','https://example.com/2:255','2:255<script>'])check(`${ref} not accepted as exact verse`,checkSourceReference(ref).kind!=='quran-reference');
check('non-string input rejected',checkSourceReference({x:1}).kind==='manual-review');
check('long input rejected',checkSourceReference('x'.repeat(301)).kind==='manual-review');
check('four explicit steps',SOURCE_REVIEW_STEPS.length===4);
check('unverified remains unverified after all steps',formatPrivateSourceReview({reference:'2:255',notes:'done',completed:[true,true,true,true]}).includes('UNVERIFIED'));
check('not a fatwa even when checked',formatPrivateSourceReview({reference:'2:255',notes:'done',completed:[true,true,true,true]}).includes('NOT an authenticity certificate, fatwa or mosque approval'));
check('truncated reference',!formatPrivateSourceReview({reference:'A'.repeat(900),notes:'',completed:[]}).includes('A'.repeat(301)));
check('truncated notes',!formatPrivateSourceReview({reference:'',notes:'X'.repeat(9000),completed:[]}).includes('X'.repeat(1001)));
check('unchecked steps visible',formatPrivateSourceReview({reference:'',notes:'',completed:[]}).includes('[ ] Find the primary publication'));
const ui=readFileSync('src/components/SourceReviewDesk.tsx','utf8');
check('UI explicitly local and no backend',!ui.includes('fetch(')&&!ui.includes('localStorage')&&!ui.includes('sessionStorage'));
check('UI has copy/clear controls',ui.includes('Copy unverified checklist')&&ui.includes('Clear everything'));
check('UI uses browser secure clipboard',ui.includes('navigator.clipboard')&&ui.includes('window.isSecureContext'));
check('UI does not directly insert HTML',!ui.includes('dangerouslySetInnerHTML'));
const app=readFileSync('src/App.tsx','utf8');
check('feature integrated into app',app.includes('<SourceReviewDesk />'));
console.log(`v82 private source review checks passed: ${passed}/${passed} assertions.`);
