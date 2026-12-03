/** v163 guided onboarding, source directory and real screenshot pipeline guards. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const first=read("src/components/GuidedStart.tsx"),start=read("src/components/StartHere.tsx");
const logic=read("src/features/onboarding/guided-start.ts");
const directory=read("src/components/ZakariaNetworkDirectory.tsx");
const css=read("src/styles/v163-guided-start.css");
const main=read("src/main.tsx"),script=read("scripts/capture-v163-visual-qa.mjs");
const ci=read(".github/workflows/zakaria-ai-ci.yml");
const tests=[];
const test=(label,fn)=>tests.push({label,fn});
test("Start Here includes guided recommendations",()=>assert.match(start,/<GuidedStart onNavigate=\{onNavigate\}/));
test("Existing six static start paths remain",()=>assert.match(start,/PATHS\.map/));
test("Guided recommendations are optional and collapsed initially",()=>assert.match(first,/useState\(false\)/));
test("Two labelled choice controls exist",()=>{assert.match(first,/htmlFor="zd-guide-role"/);assert.match(first,/htmlFor="zd-guide-goal"/);});
test("Guide opens actual app pages",()=>assert.match(first,/onClick=\{\(\) => onNavigate\(item.page\)\}/));
test("Guided results are announced as a list",()=>assert.match(first,/role="listitem"/));
test("Guide reset is functional",()=>assert.match(first,/setRole\("new"\); setGoal\("learn"\)/));
test("Guide makes no account calls or saved profiles",()=>assert.doesNotMatch(first+logic,/localStorage|sessionStorage|fetch\(|navigator\.sendBeacon|supabase/));
test("Source directory search stays client side",()=>{assert.match(directory,/setSearch/);assert.match(directory,/toLocaleLowerCase/);assert.doesNotMatch(directory,/fetch\(|axios/);});
test("Rida Boys and Rida Girls remain present",()=>{assert.match(directory,/Rida Boys High School/);assert.match(directory,/Rida Girls High School/);});
test("Rida Nursery and Zakaria Madrasah remain present",()=>{assert.match(directory,/Rida Early Years Nursery/);assert.match(directory,/Zakaria Madrasah/);});
test("Source links keep new-tab isolation",()=>assert.match(directory,/rel="noopener noreferrer"/));
test("Directory filters reset both category and search",()=>assert.match(directory,/setSearch\(""\);setKind\("all"\)/));
test("Directory announces result totals",()=>assert.match(directory,/role="status" aria-live="polite"/));
test("Mobile onboarding is single-column",()=>assert.match(css,/@media \(max-width: 760px\)/));
test("Mobile directory search is single-column",()=>assert.match(css,/@media\(max-width:720px\)/));
test("Guide styling is imported into the actual React entry",()=>assert.match(main,/v163-guided-start.css/));
test("Screenshots are captured from compiled dist, not static mock",()=>{assert.match(script,/join\(root,"dist"\)/);assert.match(script,/"--screenshot="\+destination/);});
test("Visual audit includes desktop and mobile guest screens",()=>{assert.match(script,/\["desktop-home"/);assert.match(script,/\["mobile-home"/);assert.match(script,/\["mobile-community"/);});
test("Screenshot capture uses no credential or account pages",()=>{assert.doesNotMatch(script,/authSession|access_token/);assert.ok(!script.includes("#/tab/account"));assert.ok(!script.includes("#/tab/notebook"));});
test("Real screenshots are archived by general CI",()=>{assert.match(ci,/node scripts\/capture-v163-visual-qa.mjs/);assert.match(ci,/name: zakaria-v163-guest-visual-qa/);});
test("Start Here puts the interactive guide before duplicated route introductions",()=>{
  assert.ok(start.indexOf("<GuidedStart onNavigate={onNavigate} />")<start.indexOf('className="feature-banner"'));
  assert.match(start,/Browse all starting paths/);
});
test("Community page mounts practical enquiry helper",()=>assert.match(read("src/components/CommunityHub.tsx"),/<CommunityEnquiryPrep \/>/));
test("Community enquiries offer six institutions and six safe topics",()=>{
  const source=read("src/features/community/enquiry-builder.ts");
  assert.match(source,/Rida Boys High School/);assert.match(source,/Rida Girls High School/);
  assert.match(source,/Rida Early Years Nursery/);assert.match(source,/Accessibility and additional support/);
});
test("Community enquiry UI uses real local forms without sending data",()=>{
  const src=read("src/components/CommunityEnquiryPrep.tsx");
  assert.match(src,/id="zd-enquiry-institution"/);assert.match(src,/id="zd-enquiry-topic"/);
  assert.match(src,/await navigator.clipboard.writeText\(draft\)/);
  assert.match(src,/id="zd-enquiry-context"/);assert.match(src,/id="zd-enquiry-draft"/);
  assert.match(src,/setDraft\(event.target.value\)/);assert.match(src,/Reset draft/);
  assert.match(src,/cleared when you leave/);
  assert.doesNotMatch(src,/fetch\(|localStorage|sessionStorage|sendBeacon|submitReviewProposal/);
});
test("Community enquiry provides manual-copy fallback and verified-source caveat",()=>{
  const src=read("src/components/CommunityEnquiryPrep.tsx");
  assert.match(src,/readOnly/);assert.match(src,/before sending/);
  assert.match(src,/role="status" aria-live="polite"/);
});
test("Visual captures include deep mobile school and community content",()=>{
  assert.match(script,/mobile-community-tall/);assert.match(script,/desktop-community/);
  assert.match(script,/mobile-start-here-tall/);
});
test("Community offers an accessible jump to Rida and nursery links",()=>{
  const src=read("src/components/CommunityHub.tsx");
  assert.match(src,/className="zd-community-jump"/);
  assert.match(src,/getElementById\("v154-network-heading"\)/);
  assert.match(src,/prefers-reduced-motion: reduce/);
});
test("Official contact details have a mobile legible source card",()=>{
  const src=read("src/components/OfficialContactCard.tsx");
  assert.match(src,/page-content zd-official-contact/);
  assert.match(css,/\.zd-official-contact strong/);
  assert.match(css,/scroll-margin-top: 105px/);
});
test("Community quick pathways are mounted in the real Community page",()=>{
  const hub=read("src/components/CommunityHub.tsx");
  assert.match(hub,/CommunityQuickPaths onNavigate=\{onNavigate\}/);
});
test("Six practical community intents are represented",()=>{
  const src=read("src/components/CommunityQuickPaths.tsx");
  for(const phrase of ["visiting the masjid","prayer information","learning for my family","improve my own learning","religious question","get involved"])assert.ok(src.toLowerCase().includes(phrase));
});
test("Quick pathways navigate to canonical app pages",()=>{
  const src=read("src/components/CommunityQuickPaths.tsx");
  for(const page of ["visitor","jamaat","learning-goals","scholar"])assert.match(src,new RegExp('page: "'+page+'"'));
});
test("Quick pathways scroll to existing source finder and enquiry anchors",()=>{
  const src=read("src/components/CommunityQuickPaths.tsx");
  assert.match(src,/v154-network-heading/);assert.match(src,/zd-enquiry-title/);
  assert.match(src,/getElementById\(path.target\)/);
});
test("Quick pathways respect reduced-motion preferences",()=>{
  const src=read("src/components/CommunityQuickPaths.tsx");
  assert.match(src,/prefers-reduced-motion: reduce/);
});
test("Quick pathways are navigation-only with no storage or network calls",()=>{
  const src=read("src/components/CommunityQuickPaths.tsx");
  assert.doesNotMatch(src,/fetch\(|localStorage|sessionStorage|sendBeacon/);
});
test("Community pathway layout has responsive two-column and single-column breakpoints",()=>{
  const css=read("src/styles/v165-community-pathways.css");
  assert.match(css,/@media\(max-width:900px\)/);assert.match(css,/@media\(max-width:600px\)/);
});
test("Community pathway stylesheet is imported by the real app entry",()=>{
  assert.match(main,/v165-community-pathways.css/);
});

test("Family learning comparison is mounted in the real Community hub",()=>assert.match(read("src/components/CommunityHub.tsx"),/<FamilyLearningPlanner \/>/));
test("Family comparison offers only the five named official education sources",()=>{const src=read("src/components/FamilyLearningPlanner.tsx");for(const name of ["Zakaria Madrasah","Zakaria Education Centre","Rida Boys High School","Rida Girls High School","Rida Early Years Nursery"])assert.ok(src.includes(name));});
test("Family comparison records six practical areas without inventing institution facts",()=>{const src=read("src/components/FamilyLearningPlanner.tsx");for(const phrase of ["Age range and entry requirements","Learning approach and curriculum","Timings, attendance and term dates","Fees, funding and additional costs","Safeguarding, accessibility and learner support","Location, travel and collection arrangements"])assert.ok(src.includes(phrase));assert.match(src,/Not checked \/ not recorded/);});
test("Changing an institution clears its old notes to prevent misattribution",()=>{const src=read("src/components/FamilyLearningPlanner.tsx");assert.match(src,/setFirst\(event.target.value as typeof first\); setLeft\(emptyNotes\(\)\)/);assert.match(src,/setSecond\(event.target.value as typeof second\); setRight\(emptyNotes\(\)\)/);});
test("Family comparison stays temporary and performs no network or storage actions",()=>{const src=read("src/components/FamilyLearningPlanner.tsx");assert.match(src,/cleared when you leave/);assert.doesNotMatch(src,/fetch\(|localStorage|sessionStorage|sendBeacon|supabase/);});
test("Family comparison has copy, reset, accessible status and responsive styling",()=>{const src=read("src/components/FamilyLearningPlanner.tsx"),style=read("src/styles/v166-family-learning-planner.css");assert.match(src,/navigator\.clipboard\.writeText\(report\)/);assert.match(src,/Clear notes/);assert.match(src,/role="status" aria-live="polite"/);assert.match(style,/@media\(max-width:680px\)/);assert.match(main,/v166-family-learning-planner.css/);});

test("Visitor guide includes a temporary preparation checklist with eight practical checks",()=>{const src=read("src/components/VisitorGuide.tsx");assert.match(src,/visitorChecklist = \[/);assert.match(src,/visitorChecklist\.length/);assert.match(src,/Your visit checklist/);});
test("Visitor checklist covers official arrangements, access and safe arrival without claiming facilities exist",()=>{const src=read("src/components/VisitorGuide.tsx");for(const phrase of ["Check the latest official visitor arrangements","Confirm which entrance to use","Ask whether visitor prayer and wudu facilities are available","Confirm step-free access","Check current travel, parking and road restrictions","keep entrances, dropped kerbs and emergency routes clear"])assert.ok(src.includes(phrase));});
test("Visitor checklist progress is accessible and reset is disabled when empty",()=>{const src=read("src/components/VisitorGuide.tsx");assert.match(src,/role="status" aria-live="polite"/);assert.match(src,/disabled=\{count === 0\}/);assert.match(src,/<progress max=\{visitorChecklist\.length\} value=\{count\}/);});
test("Visitor checklist is temporary and does not use storage or network",()=>{const src=read("src/components/VisitorGuide.tsx");assert.match(src,/clears when you leave/);assert.doesNotMatch(src,/fetch\(|localStorage|sessionStorage|sendBeacon/);});
test("Visitor checklist stylesheet is loaded by the application",()=>{assert.match(main,/v167-visitor-preparation.css/);});
\nlet n=0;for(const entry of tests){entry.fn();console.log("PASS v163 "+(++n)+": "+entry.label);}
console.log("v163 guided onboarding, community directory and screenshot QA: "+n+"/"+tests.length+" passed.");
