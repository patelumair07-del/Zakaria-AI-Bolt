import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {createElement} from "react";
import {MemoryRouter} from "react-router-dom";
import {RC32FeatureRoadmap} from "../../components/RC32FeatureRoadmap";
import original from "../../../PROJECT_VISION_100.json";
import extended from "../../../PROJECT_VISION_220.json";
import catalog from "./additional80.json";

const complete=[...original.features,...extended.items,...catalog.features];
describe("complete 300-entry Zakaria AI roadmap",()=>{
 it("preserves all three catalogue cohorts with unique identifiers",()=>{
  expect(original.features).toHaveLength(100);
  expect(extended.items).toHaveLength(120);
  expect(catalog.features).toHaveLength(80);
  expect(complete).toHaveLength(300);
  expect(new Set(complete.map(item=>item.id)).size).toBe(300);
  expect(complete.every(item=>item.id&&item.title&&item.category&&(item.detail||item.acceptance))).toBe(true);
 });
 it("preserves the original 220 archive checksum reference and newer cohort status counts",()=>{
  expect(catalog.original220.count).toBe(220);
  expect(catalog.original220.sha256).toBe("c724b951db72692e911873acf06a67a54f298491ee4a28e5b3e50c62bb871c7b");
  expect(catalog.additionalCount).toBe(80);
  expect(catalog.combinedProposalCount).toBe(300);
  expect(catalog.features.filter(f=>f.status==="prototype-tested")).toHaveLength(3);
  expect(catalog.features.filter(f=>f.status==="proposed")).toHaveLength(61);
  expect(catalog.features.filter(f=>f.status==="integrated-candidate")).toHaveLength(16);
 });
 it("does not convert related routes or proposals into completion claims",()=>{
  expect(original.features.every(f=>["linked-page","official-source","planned"].includes(f.status))).toBe(true);
  expect(extended.items.every(f=>f.status==="proposed")).toBe(true);
  expect(catalog.features.every(f=>["proposed","prototype-tested","integrated-candidate"].includes(f.status))).toBe(true);
 });
 it("renders the complete catalogue with a filterable, bounded initial view",()=>{
  const html=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(RC32FeatureRoadmap)));
  expect(html).toContain("Zakaria AI feature roadmap");
  expect(html).toContain("100 original requirements");
  expect(html).toContain("120 later proposals");
  expect(html).toContain("80 further proposals");
  expect(html).toContain("<strong>300</strong> tracked entries");
  expect(html).toContain("Search all 300 entries");
  expect(html).toContain("Category");
  expect(html).toContain("Catalogue cohort");
  expect(html).toContain("Original requirements (100)");
  expect(html).toContain("Historical proposals (120)");
  expect(html).toContain("Further proposals (80)");
  expect(html).toContain("Status");
  expect(html).toContain("300 of 300 entries match the current filters. Showing 40.");
  expect(html).toContain("Help &amp; privacy");
  expect((html.match(/class="rc32-roadmap-item"/g)||[]).length).toBe(40);
 });
});
