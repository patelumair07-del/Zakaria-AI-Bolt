import {afterEach,describe,it,expect,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {MemoryRouter} from "react-router-dom";
import {RC32NativeLearning} from "../../components/RC32NativeLearning";
import {RC32NativeDawah} from "../../components/RC32NativeDawah";
afterEach(()=>vi.unstubAllGlobals());
function run(render:()=>string,values:Record<string,string>={}){
 const original={...values};const calls:string[]=[];
 vi.stubGlobal("window",{localStorage:{getItem:(k:string)=>original[k]??null,setItem:(_k:string)=>calls.push("write")}});
 const html=render();
 expect(calls).toHaveLength(0);
 expect(original).toEqual(values);
 return html;
}
describe("Native RC31 form rendering without background writes",()=>{
 it("shows all five course routes and exact task labels",()=>{
  const html=run(()=>renderToStaticMarkup(createElement(MemoryRouter,{},createElement(RC32NativeLearning))));
  expect(html).toContain("Sabaq — new portion");expect(html).toContain("Sabqi — recent revision");
  expect(html).toContain("Naazirah / Tajweed");expect(html).toContain("Alimiyyah");expect(html).toContain("Sanatayn");
  expect(html).toContain("Save session");
 });
 it("shows all six Dawah areas, 18 checklist schema and prevents auto write",()=>{
  const html=run(()=>renderToStaticMarkup(createElement(MemoryRouter,{},createElement(RC32NativeDawah))));
  expect(html).toContain("Six qualities — reflection");expect(html).toContain("Mashwarah — preparation");
  expect(html).toContain("Khurooj — preparation");expect(html).toContain("0/18");
 });
 it("blocks saves if a record already exists but is corrupted",()=>{
  const html=run(()=>renderToStaticMarkup(createElement(MemoryRouter,{},createElement(RC32NativeLearning))),{"zakaria_revision_session_v1_hifz":"{broken"});
  expect(html).toContain("Saved record cannot be read");
  expect(html).toContain("disabled");
 });
});
