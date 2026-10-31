/** v153 offline scope tests; no network, credentials, provider or DB calls. */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ORIGINAL_VISION_100,VISION_CATEGORIES,filterVision,visionCounts} from "../src/features/original-vision/feature-register.ts";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const app=read("src/App.tsx"),main=read("src/main.tsx"),catalog=read("src/components/OriginalVisionLibrary.tsx"),bars=read("src/components/VisionIndicators.tsx");
const items=ORIGINAL_VISION_100;
const tests=[];const test=(name,fn)=>tests.push([name,fn]);
test("100 unique tracked requirements",()=>{assert.equal(items.length,100);assert.equal(new Set(items.map(x=>x.id)).size,100)});
test("10 categories",()=>assert.equal(VISION_CATEGORIES.length,10));
test("10 requirements in each category",()=>{for(const x of VISION_CATEGORIES)assert.equal(filterVision("",x).length,10)});
test("records are labelled rather than claimed complete",()=>{for(const x of items)assert.ok(["linked-page","official-source","planned"].includes(x.status))});
test("registered routes are only related-page status",()=>{for(const x of items.filter(x=>x.route))assert.equal(x.status,"linked-page")});
test("external sources are official-source status",()=>{for(const x of items.filter(x=>x.officialUrl))assert.equal(x.status,"official-source")});
test("all records have title and description",()=>{for(const x of items)assert.ok(x.title.length>3&&x.detail.length>20)});
test("all original seven user pages remain represented",()=>{for(const s of ["Daily Reflection","Your Journey","Ask Zakaria AI","Explore Islamic learning","How It Works","Community","Start Here"])assert.ok(items.some(x=>x.title===s))});
test("Rida boys girls nursery present",()=>{for(const s of ["Rida Boys High School","Rida Girls High School","Rida Early Years Nursery"])assert.ok(items.some(x=>x.title===s))});
test("IP and LPR both represented",()=>{assert.ok(items.some(x=>x.title==="IP project progress bar"));assert.ok(items.some(x=>x.title==="LPR or PLR progress bar"))});
test("honest new proposal labels",()=>assert.equal(items.find(x=>x.title==="Opt-in voice input").origin,"proposed"));
test("keyword search case-insensitive",()=>assert.equal(filterVision("rida").length,3));
test("select a single category",()=>assert.equal(filterVision("","Student courses").length,10));
test("counts add exactly to 100",()=>{const c=visionCounts();assert.equal(c.total,100);assert.equal(c.linked+c.external+c.planned,100)});
test("official sites restricted",()=>{for(const x of items.filter(x=>x.officialUrl))assert.ok(["www.zakariamasjid.org.uk","www.zakaria.org.uk","rbhs.org.uk","rghs.org.uk","ridanursery.org.uk"].includes(new URL(x.officialUrl).hostname))});
test("catalog has local search and navigation",()=>{assert.match(catalog,/id="v153-vision-query"/);assert.match(catalog,/onNavigate\(feature.route!\)/)});
test("IP LPR indicators not fabricated scores",()=>{assert.match(bars,/Not measured/);assert.match(bars,/not 0% results/)});
test("React Home and Explore mount v153 additions",()=>{assert.match(app,/<VisionIndicators onNavigate=\{handleNavigate\}/);assert.match(app,/<OriginalVisionLibrary onNavigate=\{handleNavigate\}/)});
test("v153 CSS included only once",()=>assert.equal(main.split('import "./styles/v153-original-vision.css";').length-1,1));
let count=0;for(const [name,fn] of tests){fn();console.log("PASS v153 "+(++count)+": "+name)}
console.log("v153 scope registry: "+count+"/"+tests.length+" passed. Not an implemented-feature count.");
