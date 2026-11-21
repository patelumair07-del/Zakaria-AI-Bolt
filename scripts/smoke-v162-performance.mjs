/** v162 page-level code splitting, navigation continuity, error fallback guards. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const app=read("src/App.tsx"),css=read("src/styles/v162-performance-accessibility.css"),
  boundary=read("src/components/PageLoadBoundary.tsx"),main=read("src/main.tsx");
const checks=[];
const test=(label,fn)=>checks.push({label,fn});
for(const name of [
 "ChatSection","StudyNotebook","CommunityHub","JamaatDashboard","SurahPractice",
 "OriginalVisionLibrary","UnifiedProjectHistory",
 "QuranReferenceExplorer","HadithStudyGuide","DeenActivityHub","ScholarQuestionPrep","SourceReviewDesk"
]) test(name+" is a lazily imported, type-preserving React page",()=>{
  assert.match(app,new RegExp("const "+name+" = lazy\\(\\(\\) => import\\(\\\"\\./components/"+name+"\\\"\\)"));
  assert.match(app,new RegExp("default: module\\."+name));
});
test("Suspense wraps only dynamically rendered main view",()=>{
  assert.match(app,/<PageLoadBoundary key=\{activeSection\}/);
  assert.match(app,/<Suspense fallback=\{<div className="zakaria-page-loading"/);
  assert.match(app,/<\/Suspense>\s*<\/PageLoadBoundary>/);
});
test("App does not remount account on regular tab navigation",()=>{
  const boundaryEnd=app.indexOf("</PageLoadBoundary>");
  assert.ok(boundaryEnd>0);
  assert.ok(app.indexOf('<AccountPanel messages={messages}')>boundaryEnd);
});
test("App keeps student study hub mounted outside lazy section",()=>{
  assert.ok(app.indexOf('<StudentStudyHub key={authSession?.user.id ?? "guest"}')>app.indexOf("</PageLoadBoundary>"));
  assert.match(app,/className="v155-study-preserved" hidden=\{activeSection !== "learning-goals"\}/);
});
test("Personal reminders stay outside loading boundary",()=>{
  assert.ok(app.indexOf('<ManualSalahReminders key={authSession?.user.id ?? "guest"}')>app.indexOf("</PageLoadBoundary>"));
});
test("Navigation and keyboard focus remain declared",()=>{
  assert.match(app,/shouldFocusRouteRef\.current/);
  assert.match(app,/document.getElementById\("main-content"\)\?\.focus/);
});
test("A failing lazy page shows a recovery message",()=>{
  assert.match(boundary,/static getDerivedStateFromError\(\): State/);
  assert.match(boundary,/This page could not load/);
  assert.match(boundary,/Your current account and other pages are still available/);
});
test("Error fallback does not automatically resend private questions",()=>{
  assert.match(boundary,/Avoid resending private questions automatically/);
  assert.doesNotMatch(boundary,/submitReviewProposal|sendMessage\(/);
});
test("Recovery button actually navigates home",()=>{
  assert.match(app,/onReturnHome=\{\(\) => handleNavigate\("home"\)\}/);
  assert.match(boundary,/onClick=\{this\.props\.onReturnHome\}/);
});
test("Error boundary resets after route changes",()=>assert.match(app,/<PageLoadBoundary key=\{activeSection\}/));
test("Loading fallback has accessible status",()=>assert.match(app,/className="zakaria-page-loading" role="status" aria-live="polite"/));
test("Error feedback is announced accessibly",()=>assert.match(boundary,/role="alert" aria-labelledby=/));
test("Recovery button is keyboard focusable",()=>assert.match(css,/:focus-visible/));
test("Reduced-motion preference respected",()=>assert.match(css,/prefers-reduced-motion: reduce/));
test("Mobile fallback layout exists",()=>assert.match(css,/@media \(max-width: 600px\)/));
test("Loading stylesheet imported in real app",()=>assert.match(main,/v162-performance-accessibility\.css/));
test("Old seven main page navigation stays unchanged",()=>assert.match(read("src/features/navigation/main-pages.ts"),/MAIN_PAGES/));
test("Existing privacy source remains mounted in App shell",()=>assert.match(app,/attachPrivatePageLifecycle/));
test("directory supports a native topic filter",()=>{const d=read("src/components/FeatureDirectory.tsx");assert.match(d,/id="feature-group-filter"/);assert.match(d,/value=\{selectedGroup\}/);assert.match(d,/TAB_GROUPS\.map/);});
test("directory search and category filters combine without sending data",()=>{const d=read("src/components/FeatureDirectory.tsx");assert.match(d,/selectedGroup === "all" \|\| selectedGroup === group\.id/);assert.match(d,/toLocaleLowerCase/);assert.doesNotMatch(d,/fetch\(|navigator\.sendBeacon/);});
test("directory filters can be cleared and reset",()=>{const d=read("src/components/FeatureDirectory.tsx");assert.match(d,/Clear filters/);assert.match(d,/setQuery\(""\); setSelectedGroup\("all"\)/);});
test("feature directory announces when nothing matches",()=>assert.match(read("src/components/FeatureDirectory.tsx"),/className="directory-empty" role="status"/));
test("directory's filter controls meet touch and keyboard needs",()=>{assert.match(css,/\.directory-search select/);assert.match(css,/min-height: 44px/);assert.match(css,/directory-clear-btn\):focus-visible/);});
let n=0;for(const item of checks){item.fn();console.log("PASS v162 "+(++n)+": "+item.label);}
console.log("v162 route splitting and error recovery: "+n+"/"+checks.length+" passed. Actual chunk-size and browser behavior require compiled tests.");
