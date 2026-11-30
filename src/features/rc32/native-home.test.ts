import {describe,it,expect,vi,afterEach} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {createElement} from "react";
import {MemoryRouter} from "react-router-dom";
import App from "../../App";
import {RC31_ROUTE_IDS,destinationFor} from "./route-registry";
const record=JSON.stringify({version:1,done:[true,false,false],mins:[10,15,20]});
afterEach(()=>vi.unstubAllGlobals());
function render(path:string,storage:Record<string,string>={}){
 const data={...storage};
 vi.stubGlobal("window",{localStorage:{getItem:(key:string)=>data[key]??null},matchMedia:()=>({matches:false})});
 const content=renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:[path]},createElement(App)));
 return {content, data};
}
describe("Native Home RC31 component integration — candidate",()=>{
 it.each(["/","/home"])("renders Hero, four shortcuts, integrated Today and chat on %s",(path)=>{
  const {content}=render(path,{"zakaria_revision_session_v1_hifz":record});
  expect(content).toContain("A place to begin");
  expect(content).toContain("Start with what you need");
  expect(content).toContain("Quick Find · 24 routes");
  expect(content).toContain("Your learning at a glance");
  expect(content).toContain("Sabqi");
  expect(content).toContain("Ask about Islamic learning");
  expect(content).toContain("Hifz");
  expect(content).toContain('href="/revision"');
  expect(content).not.toContain("<iframe");
  expect(content).not.toContain("aria-modal");
  expect((content.match(/<h1/g)||[]).length).toBe(1);
 });
 it("does not mutate existing study session values during server render",()=>{
  const data={"zakaria_revision_session_v1_hifz":record};
  const before=JSON.stringify(data);
  const result=render("/",data);
  expect(JSON.stringify(result.data)).toBe(before);
 });
 it("does not mislabel a non-home Bolt preview route as fully migrated",()=>{
  const {content}=render("/ask");
  expect(content).toContain("limited Bolt preview section");
  expect(content).not.toContain("Quick Find · 24 routes");
 });
 it("keeps native Today on a separate route for continuity",()=>{
  const {content}=render("/today");
  expect(content).toContain("Your learning at a glance");
  expect(content).not.toContain("Start with what you need");
  expect(content).not.toContain("<iframe");
 });
});

describe("RC35 direct original destinations",()=>{
 it.each(["legacy-fallback?route=notebook","legacy-fallback?route=updates"])("opens a truthful fallback for %s",(path)=>{
  const {content}=render("/"+path);
  expect(content).toContain("Requested original destination:");
  expect(content).not.toContain("A place to begin");
  expect(content).not.toContain("<iframe");
 });
 it("does not silently display Home for unknown URLs",()=>expect(render("/unknown").content).toContain("Page not found"));
});

describe("RC35 recovered prayer tool and staging account",()=>{
 it("renders manual beginning-time controls without inventing any prayer times",()=>{
  const {content}=render("/salah");
  expect(content).toContain("Manually confirmed Salah beginning-time reminders");
  expect(content).toContain("No live or authorised timetable is configured");
  expect((content.match(/type="time"/g)||[])).toHaveLength(17);
  expect(content).toContain('href="/legacy-fallback?route=salah"');
 });
 it("keeps congregation times distinct and links to preserved source",()=>{
  const {content}=render("/jamaat");
  expect(content).toContain("Jumuah times must be confirmed separately");
  expect(content).not.toContain('type="time"');
 });
 it("leaves auth disabled by default",()=>{
  const {content}=render("/account");
  expect(content).toContain("Staging account access is disabled");
  expect(content).not.toContain('type="password"');
 });
});

describe("RC36 knowledge route candidates",()=>{
 it.each([["surah","Surah directory"],["quran-references","Qur’an reference finder"],["scholar","Prepare a question for a scholar"],["source-review","Source review checklist"]])("renders %s natively with preserved fallback",(route,label)=>{
  const {content}=render("/"+route);
  expect(content).toContain(label);
  expect(content).toContain('href="/legacy-fallback?route='+route+'"');
  expect(content).not.toContain("<iframe");
 });
 it("does not present scholar contact or verified rulings",()=>expect(render("/scholar").content).toContain("not a messaging service, a fatwa or an appointment"));
});

describe("RC37 native learning routes",()=>{
 it.each([["daily-deen","Daily Deen reflection"],["duas","Qur’anic duas"],["hadith-guide","Hadith study guide"],["deen-tools","Personal Deen tools"],["journey","My learning journey"],["start-here","Start here"]])("renders %s with fallback",(route,label)=>{
  const {content}=render("/"+route);expect(content).toContain(label);expect(content).toContain('href="/legacy-fallback?route='+route+'"');expect(content).not.toContain("<iframe");
 });
 it("preserves original dua preferences during rendering",()=>{
 const key="zakaria-ai.daily-dua.preferences.v1",raw=JSON.stringify({favoriteIds:["increase-knowledge"],completedDayKeys:["2026-11-24"],showTransliteration:false});
 expect(render("/duas",{[key]:raw}).data[key]).toBe(raw);
 });
});

describe("RC38 final native route candidates",()=>{
 it.each([["updates","Community and education directory"],["visitor","Visitor guide"],["notebook","Private study notebook"],["how-it-works","How Zakaria AI works"]])("renders %s with original fallback",(route,label)=>{
 const {content}=render("/"+route);expect(content).toContain(label);expect(content).toContain('href="/legacy-fallback?route='+route+'"');expect(content).not.toContain("<iframe");
 });
 it("lists the recovered navigation groups",()=>expect(render("/tools").content).toContain("All Zakaria AI tools"));
});

it("renders an account-free weekly handout and an explicit local schedule warning",()=>{
 expect(render("/revision").content).toContain("Printable weekly study handout");
 expect(render("/activities").content).toContain("No authorised local Tabligh schedule is configured");
});

describe("All 24 native candidate destinations",()=>{
 it.each(RC31_ROUTE_IDS)("renders canonical preview %s without an archive iframe",(id)=>{
 const {content}=render(destinationFor(id));
 expect((content.match(/<h1/g)||[]).length).toBe(1);
 expect(content).not.toContain("Requested original destination:");
 expect(content).not.toContain("Page not found");
 expect(content).not.toContain("<iframe");
 });
});
