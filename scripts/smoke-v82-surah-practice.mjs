import assert from 'node:assert/strict';
import {makeSurahPracticeQuestion} from '../src/features/surah-practice.ts';
import {SURAHS} from '../src/zakaria-ai/quran/surahs.ts';
import {readFileSync} from 'node:fs';
let passed=0;
const check=(name,ok)=>{assert.ok(ok,name);passed++;};
check('all 114 surahs have metadata',SURAHS.length===114);
check('all surah numbers are consecutive',SURAHS.every((s,i)=>s.number===i+1));
for(let i=0;i<114;i++){
 const q=makeSurahPracticeQuestion(i,0);
 check(`question ${i} uses known source metadata`,q && q.surahNumber>=1 && q.surahNumber<=114 && q.choices.length===4);
 check(`question ${i} has four unique surahs`,new Set(q.choices.map(x=>x.number)).size===4);
 check(`question ${i} contains exactly one matching choice`,q.choices.filter(x=>x.number===q.correctNumber).length===1);
 check(`question ${i} never invents metadata`,q.choices.every(x=>SURAHS.some(s=>s.number===x.number&&s.englishName===x.label)));
}
for(const val of [-1,1.5,Infinity,NaN,10_001])check(`invalid index ${val} fails safely`,makeSurahPracticeQuestion(val)===null);
for(const val of [-1,1.5,Infinity,NaN,10_001])check(`invalid seed ${val} fails safely`,makeSurahPracticeQuestion(0,val)===null);
check('different seeds change the question',makeSurahPracticeQuestion(0,0).surahNumber!==makeSurahPracticeQuestion(0,13).surahNumber);
check('quran metadata from existing source not external model',readFileSync('src/features/surah-practice.ts','utf8').includes('getSurahMeta'));
const ui=readFileSync('src/components/SurahPractice.tsx','utf8');
check('component contains no persistence or remote data',!ui.includes('fetch(')&&!ui.includes('localStorage')&&!ui.includes('sessionStorage'));
check('component requires answer before next card',ui.includes('disabled={!revealed}'));
check('component integrated',readFileSync('src/App.tsx','utf8').includes('<SurahPractice />'));
console.log(`v82 surah learning cards passed: ${passed}/${passed} assertions.`);
