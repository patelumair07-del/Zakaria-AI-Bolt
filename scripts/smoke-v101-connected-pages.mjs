import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALL_TABS, getTabFromHash, groupForTab, tabPath } from '../src/features/navigation/full-tabs.ts';
import { relatedPages } from '../src/features/navigation/related-pages.ts';
import { validateReferenceInput } from '../src/features/navigation/quran-reference-tool.ts';
import { JOURNEY_STEPS, completedJourneyCount, toggleJourneyStep } from '../src/features/navigation/journey-plan.ts';
const read = file => fs.readFileSync(file, 'utf8');
const app=read('src/App.tsx'), header=read('src/components/Header.tsx'), style=read('src/styles/global.css');
const comps={
  'start-here': read('src/components/StartHere.tsx'),
  'journey': read('src/components/JourneyDashboard.tsx'),
  'quran-references': read('src/components/QuranReferenceExplorer.tsx'),
  'hadith-guide': read('src/components/HadithStudyGuide.tsx'),
  'help': read('src/components/HelpAndPrivacy.tsx'),
  'how-it-works': read('src/components/HowItWorks.tsx'),
};
let checks=0;
const check=(label,fn)=>{fn(); checks++; console.log('PASS',label)};
check('expanded navigation has exactly 24 full pages',()=>assert.equal(ALL_TABS.length,24));
check('no duplicate page IDs',()=>assert.equal(new Set(ALL_TABS.map(x=>x.id)).size,24));
for(const id of Object.keys(comps)) {
  check(`${id}: link roundtrips`,()=>assert.equal(getTabFromHash(tabPath(id)),id));
  check(`${id}: added in the route renderer`,()=>assert.ok(app.includes(`activeSection === "${id}"`)));
  check(`${id}: group mapping exists`,()=>assert.ok(groupForTab(id).tabs.some(x=>x.id===id)));
  check(`${id}: page has named heading`,()=>assert.match(comps[id],/aria-labelledby=/));
  check(`${id}: page has own content`,()=>assert.ok(comps[id].length>700));
}
for(const tab of ALL_TABS){
  check(`${tab.id}: valid related destinations`,()=>{
    const related=relatedPages(tab.id);assert.ok(related.length>=1 && related.length<=3);
    assert.equal(new Set(related).size,related.length);
    for(const dest of related){ assert.notEqual(dest,tab.id); assert.ok(ALL_TABS.some(x=>x.id===dest)); }
  });
}
check('old journey fragment supported',()=>assert.equal(getTabFromHash('#your-journey'),'journey'));
check('old start fragment supported',()=>assert.equal(getTabFromHash('#start'),'start-here'));
for(const [surah,ayah] of [[1,1],[2,255],[114,6]]) {
  check(`Quran reference bounds ${surah}:${ayah}`,()=>{
    const result=validateReferenceInput(String(surah),String(ayah));assert.equal(result.ok,true);
    assert.equal(result.url,`https://quran.com/${surah}/${ayah}`);
  });
}
for(const [surah,ayah] of [['0','1'],['115','1'],['2','287'],['114','7'],['1','0'],['x','2'],['2','3.5'],['2','-1'],['2','1;alert(1)'],['',''],['1234','2']]) {
  check(`invalid reference ${surah}:${ayah}`,()=>assert.equal(validateReferenceInput(surah,ayah).ok,false));
}
check('URL only built for validated numeric reference',()=>{
  const result=validateReferenceInput('2','255');assert.equal(result.ok,true);assert.equal(result.url,'https://quran.com/2/255');
});
check('journey begins empty',()=>assert.equal(completedJourneyCount([]),0));
check('journey contains six user-chosen study steps',()=>assert.equal(JOURNEY_STEPS.length,6));
check('journey step IDs unique',()=>assert.equal(new Set(JOURNEY_STEPS.map(x=>x.id)).size,6));
for(const step of JOURNEY_STEPS) {
  check(`${step.id}: checkbox toggles on and off`,()=>{
    const active=toggleJourneyStep([],step.id);assert.deepEqual(active,[step.id]);assert.deepEqual(toggleJourneyStep(active,step.id),[]);
  });
  check(`${step.id}: destination exists`,()=>assert.ok(ALL_TABS.some(x=>x.id===step.page)));
}
check('completion count stays bounded by unique steps',()=>assert.equal(completedJourneyCount(['read','read','dua']),2));
check('journey is App-state, not user profiling',()=>assert.match(app,/useState<JourneyStepId\[\]>\(\[\]\)/));
check('journey checkbox has no storage write',()=>assert.doesNotMatch(comps['journey'],/localStorage|fetch\(/));
check('quran page does not fetch or invent scripture',()=>assert.doesNotMatch(comps['quran-references'],/fetch\(|\.innerHTML/));
check('external Quran links have safe rel',()=>assert.match(comps['quran-references'],/noopener noreferrer/));
check('hadith guide contains no fabricated hadith quotes',()=>assert.doesNotMatch(comps['hadith-guide'],/sunnah\.com\/.*\/\d+/));
check('hadith guide checkbox is user operated',()=>assert.match(comps['hadith-guide'],/onChange=/));
check('help includes independence disclosure',()=>assert.match(comps.help,/independent educational project/));
check('help includes history privacy disclosure',()=>assert.match(comps.help,/off by default/));
check('start route does not claim official mosque status',()=>assert.match(comps['start-here'],/not a scholar or an official mosque channel/));
check('all related pages rendered on non-home feature views',()=>assert.match(app,/activeSection !== "home" && <RelatedPages/));
check('related links use navigation action instead of external URLs',()=>{
  const source=read('src/components/RelatedPages.tsx');assert.match(source,/onNavigate\(id\)/);assert.doesNotMatch(source,/window\.open/);
});
check('header exposes seven screenshot-matching main pages',()=>{const main=read('src/features/navigation/main-pages.ts');assert.equal((main.match(/\{ id: "(?:daily-deen|journey|chat|explore|how-it-works|updates|start-here)"/g)||[]).length,7);});
check('quick links use accessible navigation',()=>assert.match(header,/aria-label="Seven main pages"/));
check('local feature search is not sent to a server',()=>{const dir=read('src/components/FeatureDirectory.tsx');assert.match(dir,/type="search"/);assert.doesNotMatch(dir,/fetch\(|axios|sendBeacon/);});
check('related cards use accessible semantic buttons',()=>assert.match(read('src/components/RelatedPages.tsx'),/<button key=\{id\} type="button"/));
check('responsive connected card layouts',()=>assert.match(style,/@media \(max-width: 720px\)/));
check('new pages rendered without changing active account session',()=>{
  const handler=app.slice(app.indexOf('const handleNavigate'),app.indexOf('const handleSend'));
  assert.doesNotMatch(handler,/setAuthSession|null\)|clearChat\(/);
});
check('chat-history consent remains false initially',()=>assert.match(app,/useState\(false\);\n  const \[activePathway/));
console.log(`\n${checks}/${checks} v101 connected-pages assertions passed.`);
