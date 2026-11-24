import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {createElement} from "react";
import {MemoryRouter} from "react-router-dom";
import {RC32FeatureRoadmap} from "../../components/RC32FeatureRoadmap";
import catalog from "./additional80.json";
describe("80 requested extra feature proposals",()=>{
 it("adds 80 unique proposed records without changing base 220 archive",()=>{
  expect(catalog.original220.count).toBe(220);
  expect(catalog.original220.sha256).toBe("c724b951db72692e911873acf06a67a54f298491ee4a28e5b3e50c62bb871c7b");
  expect(catalog.additionalCount).toBe(80);
  expect(catalog.combinedProposalCount).toBe(300);
  expect(catalog.features).toHaveLength(80);
  expect(catalog.features.filter(f=>f.status==="prototype-tested")).toHaveLength(3);
  expect(catalog.features.filter(f=>f.status==="proposed")).toHaveLength(65);
  expect(catalog.features.filter(f=>f.status==="integrated-candidate")).toHaveLength(12);
  expect(new Set(catalog.features.map(f=>f.id)).size).toBe(80);
  expect(new Set(catalog.features.map(f=>f.title.toLocaleLowerCase())).size).toBe(80);
  expect(new Set(catalog.features.map(f=>f.category)).size).toBe(8);
 });
 it("does not imply anything has been completed or approved",()=>{
  for(const f of catalog.features){
   expect(["proposed","prototype-tested","integrated-candidate"]).toContain(f.status);
   if(f.status==="proposed")expect(f.implementationEvidence).toBeNull();
   if(f.status!=="proposed")expect(f.implementationEvidence).toBeTruthy();
   expect(f.title.length).toBeGreaterThan(10);
   expect(f.acceptance.length).toBeGreaterThan(40);
  }
 });
 it("displays a searchable, collapsed roadmap instead of 80 main-menu buttons",()=>{
  const html=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(RC32FeatureRoadmap)));
  expect(html).toContain("Additional 80 feature proposals");
  expect(html).toContain("300-item");
  expect(html).toContain("0 production-certified");
  expect(html).toContain("3 tested previews, 12 integrated candidates, 65 still proposed");
  expect((html.match(/<details/g)||[]).length).toBe(8);
  expect(html).toContain("Requires authorisation");
 });
});
