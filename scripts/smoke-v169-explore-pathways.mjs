import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALL_TABS } from "../src/features/navigation/full-tabs.ts";

const source=readFileSync(new URL("../src/components/ExploreHighlights.tsx",import.meta.url),"utf8");
const collections=source.slice(source.indexOf("const collections:"),source.indexOf("export function ExploreHighlights"));
const checks=[];
const check=(name,fn)=>checks.push({name,fn});
check("Explore keeps all original collections",()=>{for(const title of ["Qur’an & hadith sources","Learn at your pace","Salah & daily practice","Mosque & community"])assert.ok(collections.includes(title));});
check("Explore adds a dedicated student learning collection",()=>assert.match(collections,/title: 'Student learning'/));
check("student collection links to the existing Study Hub",()=>assert.match(collections,/page: 'learning-goals', label: 'Student Study Hub'/));
check("student collection links to existing notebook and journey pages",()=>{assert.match(collections,/page: 'notebook'/);assert.match(collections,/page: 'journey'/);});
check("Explore adds a distinct Da’wah and Tabligh collection",()=>assert.match(collections,/title: 'Da’wah & Tabligh'/));
check("Da’wah collection includes the Six Points and Five Masjid A’maals",()=>{assert.match(collections,/Six Points/);assert.match(collections,/Five Masjid A’maals/);});
check("Da’wah collection directs changing local arrangements to official channels",()=>assert.match(collections,/Confirm local arrangements through official channels/));
check("Da’wah links resolve to existing start, chat and source-review pages",()=>{for(const id of ["start-here","chat","source-review"])assert.ok(ALL_TABS.some(tab=>tab.id===id),id);});
check("every Explore destination resolves to an existing full page",()=>{const ids=[...collections.matchAll(/page: '([^']+)'/g)].map(match=>match[1]);assert.ok(ids.length>=18);for(const id of ids)assert.ok(ALL_TABS.some(tab=>tab.id===id),id);});
check("all collection links remain explicit non-submit buttons",()=>assert.match(source,/<button type="button" key=\{link\.page\} onClick=\{\(\) => onNavigate\(link\.page\)\}/));
check("intro accurately describes all six visible collections",()=>assert.match(source,/Explore six guided collections/));
check("Explore decorative collection icons avoid unsupported Arabic ornament glyphs",()=>assert.doesNotMatch(collections,/۞/));
let passed=0;for(const item of checks){item.fn();console.log("PASS v169 "+(++passed)+": "+item.name);}
console.log("v169 Explore learning and community pathways: "+passed+"/"+checks.length+" passed; static local assertions only.");
