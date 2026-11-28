import {afterEach,describe,expect,it,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {MemoryRouter} from "react-router-dom";
import {RC32TodayOverview} from "./RC32TodayOverview";
const names=["hifz","alim","sanatayn","naazirah","arabic"];
function withStorage(values:Record<string,string>,assertions:(markup:string)=>void){
 let reads=0;
 vi.stubGlobal("window",{localStorage:{getItem:(key:string)=>{reads++;return values[key]??null;}}});
 try{
  const markup=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(RC32TodayOverview)));
  assertions(markup);
  expect(reads).toBeGreaterThan(0);
 }finally{vi.unstubAllGlobals();}
}
afterEach(()=>vi.unstubAllGlobals());
function revision(done:boolean[]=[true,false,false]){return JSON.stringify({version:1,done,mins:[10,20,30]})}
function dawah(){
 return JSON.stringify({version:1,areas:Object.fromEntries(["qualities","taleem","mashwarah","gasht","khurooj","sharing"].map(k=>[k,[true,false,false]]))});
}
describe("RC31 Today component parity (not canonical 24-route certification)",()=>{
 it("renders real saved data and leaves it unchanged",()=>{
   const saved={zakaria_revision_session_v1_hifz:revision(),zakaria_dawah_prep_v1:dawah()};
   const before=JSON.stringify(saved);
   withStorage(saved,html=>{
     expect(html).toContain("Your learning at a glance");
     expect(html).toContain("1 / 3");
     expect(html).toContain("6 / 18");
     expect(html).toContain("Sabqi");
     expect(html).toContain("60 minutes planned");
     expect(html).toContain("Compare planned revision minutes");
     expect(html).toContain("Combined planned time");
     expect(html).toContain("not verified practice");
     expect(html).toContain("Hifz");
     expect(html).toContain('href="/learning-goals?course=hifz"');
   expect(html).toContain('href="/revision?course=hifz"');
   });
   expect(JSON.stringify(saved)).toBe(before);
 });
 it("shows only two courses in the initial, expandable view",()=>{
  const saved=Object.fromEntries(names.map(id=>["zakaria_revision_session_v1_"+id,revision()]));
  withStorage(saved,html=>{
   expect(html).toContain("Show more saved courses (3)");
   expect(html).toMatch(/<details[^>]*class="rc32-more"/);
   expect((html.match(/class="rc32-course-card"/g)||[]).length).toBe(5);
   expect((html.match(/<meter /g)||[]).length).toBe(5);
   expect(html).toContain("Combined planned time");
   expect(html).toContain("Naazirah / Tajweed");
   expect(html).toContain('href="/revision?course=alimiyyah"');
   expect(html).toContain('href="/revision?course=sanatayn"');
   expect(html).toContain('href="/revision?course=naazirah"');
   expect(html).toContain('href="/revision?course=arabic"');
  });
 });
 it("keeps malformed storage data untouched and shows recovery advice",()=>{
  const saved={zakaria_revision_session_v1_hifz:"not-valid-json",zakaria_revision_session_v1_arabic:revision()};
  withStorage(saved,html=>{
   expect(html).toContain("Some saved records could not be read");
   expect(html).toContain("Arabic foundations");
   expect(html).not.toContain("<h2>Hifz</h2>");
  });
  expect(saved.zakaria_revision_session_v1_hifz).toBe("not-valid-json");
 });
 it("labels all available next-step links honestly",()=>{
  withStorage({},html=>{
   expect(html).toContain('href="/learning-goals"');
   expect(html).toContain('href="/activities"');
   expect(html).toContain('href="/explore#explore"');
   expect(html).toContain('href="/"');
   expect(html).toContain("seven-key encrypted backups");
     expect(html).toContain("exact RC31 parity remains unverified");
     expect(html).toContain('href="/salah"');
   expect(html).not.toContain("All 24 routes migrated");
  });
 });
 it("reports unavailable browser storage without changing it",()=>{
  vi.stubGlobal("window",{localStorage:{getItem:()=>{throw Error("blocked")}}});
  try{
   const html=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(RC32TodayOverview)));
   expect(html).toContain("Browser storage unavailable");
   expect(html).not.toContain("Some saved records could not be read");
  }finally{vi.unstubAllGlobals();}
 });
});

describe("RC33 revision workload display",()=>{
 it("distinguishes checked, unchecked and total planned time",()=>{
  withStorage({zakaria_revision_session_v1_hifz:revision()},html=>{
   expect(html).toContain("20 min planned");
   expect(html).toContain("50 minutes planned for unchecked tasks");
   expect(html).toContain("Planned time for unchecked tasks");
   expect(html).toContain("Checked tasks do not verify practice or attendance");
  });
 });
 it("does not recommend another task when all saved checkmarks are set",()=>{
  withStorage({zakaria_revision_session_v1_hifz:revision([true,true,true])},html=>{
   expect(html).toContain("All saved session tasks checked");
   expect(html).toContain("0 minutes planned for unchecked tasks");
   expect(html).not.toContain("· 0 min planned");
  });
 });
});
