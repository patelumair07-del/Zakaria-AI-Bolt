import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALL_TABS } from "../src/features/navigation/full-tabs.ts";

const app=readFileSync(new URL("../src/App.tsx",import.meta.url),"utf8");
const missing=[];
for(const tab of ALL_TABS){
  const id=tab.id;
  const mapped=id==="home"
    ? /activeSection === "home" \? \(/.test(app)
    : id==="account"
      ? /id="tab-panel-account"[\s\S]*?hidden=\{activeSection !== "account"\}/.test(app)
      : app.includes(`activeSection === "${id}"`);
  if(!mapped)missing.push(id);
}
assert.deepEqual(missing,[],"Every canonical navigation identity must map to a rendered App route");
assert.equal(ALL_TABS.length,24,"The canonical destination registry should contain 24 identities");
assert.equal(new Set(ALL_TABS.map(tab=>tab.id)).size,24,"Destination identities must be unique");
console.log("PASS: all 24 canonical destination identities map to a dedicated App route.");
console.log("PASS: Home and Account special mounting paths are explicitly covered.");
console.log("PASS: route registry contains 24 unique identities.");
console.log("24-destination App mapping audit: 3/3 passed; static source assertions only.");
