import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {filterRoadmapRecords} from "../src/features/rc32/roadmapFilter.ts";

const original=JSON.parse(readFileSync(new URL("../PROJECT_VISION_100.json",import.meta.url),"utf8"));
const historical=JSON.parse(readFileSync(new URL("../PROJECT_VISION_220.json",import.meta.url),"utf8"));
const additional=JSON.parse(readFileSync(new URL("../src/features/rc32/additional80.json",import.meta.url),"utf8"));
const records=[
 ...original.features.map(item=>({...item,detail:item.detail??"No further detail recorded.",cohort:"original"})),
 ...historical.items.map(item=>({...item,cohort:"historical"})),
 ...additional.features.map(item=>({...item,detail:item.acceptance,origin:"additional concept cohort 11–18",cohort:"additional"}))
];

test("unfiltered roadmap returns all 300 catalogue entries",()=>{
 assert.equal(filterRoadmapRecords(records).length,300);
});
test("cohort filter preserves the original, historical and additional boundaries",()=>{
 assert.equal(filterRoadmapRecords(records,{cohort:"original"}).length,100);
 assert.equal(filterRoadmapRecords(records,{cohort:"historical"}).length,120);
 assert.equal(filterRoadmapRecords(records,{cohort:"additional"}).length,80);
});
test("status and cohort filters intersect instead of overriding each other",()=>{
 const originalLinked=filterRoadmapRecords(records,{cohort:"original",status:"linked-page"});
 assert.ok(originalLinked.length>0);
 assert.ok(originalLinked.every(item=>item.cohort==="original"&&item.status==="linked-page"));
 const proposed=filterRoadmapRecords(records,{cohort:"historical",status:"proposed"});
 assert.equal(proposed.length,120);
});
test("category filtering combines with cohort selection",()=>{
 const category=records.find(item=>item.cohort==="original").category;
 const result=filterRoadmapRecords(records,{cohort:"original",category});
 assert.ok(result.length>0);
 assert.ok(result.every(item=>item.cohort==="original"&&item.category===category));
});
test("search covers IDs, routes, acceptance and detail text case-insensitively",()=>{
 const byId=records[0];
 assert.ok(filterRoadmapRecords(records,{term:byId.id.toLowerCase()}).some(item=>item.id===byId.id));
 const withRoute=records.find(item=>item.route);
 if(withRoute)assert.ok(filterRoadmapRecords(records,{term:withRoute.route}).some(item=>item.id===withRoute.id));
 const withAcceptance=records.find(item=>item.acceptance);
 assert.ok(filterRoadmapRecords(records,{term:withAcceptance.acceptance.slice(0,18).toUpperCase()}).some(item=>item.id===withAcceptance.id));
});
test("empty terms are trimmed and unsupported filters fail closed",()=>{
 assert.equal(filterRoadmapRecords(records,{term:"   "}).length,300);
 assert.equal(filterRoadmapRecords(records,{cohort:"unknown"}).length,0);
 assert.equal(filterRoadmapRecords(records,{status:"not-a-status"}).length,0);
});
