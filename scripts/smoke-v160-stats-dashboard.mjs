/** v160 source-truth, no-telemetry internal engineering dashboard regression tests. */
import assert from "node:assert/strict";
import { collectAdvancedStats, progressString, renderAdvancedHtml, renderAdvancedMarkdown } from "./report-advanced-stats.mjs";
const x=collectAdvancedStats();
const h=renderAdvancedHtml(x),m=renderAdvancedMarkdown(x);
const checks=[
["v160 schema",()=>assert.equal(x.version,160)],
["100 original items",()=>assert.equal(x.original.total,100)],
["71 associated pages",()=>assert.equal(x.original.linked,71)],
["six official source links",()=>assert.equal(x.original.official,6)],
["23 planned original requirements",()=>assert.equal(x.original.planned,23)],
["all 100 original statuses partition correctly",()=>assert.equal(x.original.linked+x.original.official+x.original.planned,100)],
["original category group count",()=>assert.equal(x.original.categories.length,10)],
["each original category has ten items",()=>assert.ok(x.original.categories.every(c=>c.total===10))],
["each original category has normalized tracked statuses",()=>assert.ok(x.original.categories.every(c=>c["linked-page"]+c["official-source"]+c.planned===c.total))],
["new proposals total 120",()=>assert.equal(x.extensions.total,120)],
["all new extensions explicitly proposed",()=>assert.equal(x.extensions.proposed,120)],
["ten proposal categories",()=>assert.equal(x.extensions.categories.length,10)],
["each proposed category has twelve tracked ideas",()=>assert.ok(x.extensions.categories.every(c=>c.total===12))],
["seven distinct page declarations",()=>assert.equal(x.navigation.declared,7)],
["seven page definitions have expected labels",()=>assert.ok(x.navigation.pages.every(p=>p.id&&p.label))],
["four distinct study courses",()=>assert.equal(x.studentCourses.declared,4)],
["twelve optional stored boolean slots",()=>assert.equal(x.studentCourses.optionalSchemaSlots,12)],
["finite bounded progress bars",()=>assert.equal(progressString(3,4).length,20)],
["zero progress bar",()=>assert.equal(progressString(0,10),"░".repeat(20))],
["full progress bar",()=>assert.equal(progressString(10,10),"█".repeat(20))],
["invalid progress numbers fail",()=>assert.throws(()=>progressString(11,10))],
["report includes category composition",()=>assert.match(m,/Original scope by category/)],
["report explicitly rejects feature-completion extrapolation",()=>assert.match(m,/NOT account telemetry or a feature-completion certificate/)],
["release gates are not marketed as LPR",()=>assert.match(m,/This is NOT LPR/)],
["no invented globally measured IP",()=>assert.equal(x.ip.measured,false)],
["no invented globally measured LPR",()=>assert.equal(x.lpr.measured,false)],
["release gate count is six",()=>assert.equal(x.release.totalGates,6)],
["historically verified gate count is two",()=>assert.equal(x.release.documentedBaselineGates,2)],
["no claimed production authorisation",()=>assert.ok(x.release.gates.some(g=>g.state==="not-approved"))],
["source inventory includes actual TS files",()=>assert.ok(x.inventory.sourceFiles>20)],
["source inventory includes SQL migrations",()=>assert.ok(x.inventory.migrations>0)],
["source inventory includes CI workflows",()=>assert.ok(x.inventory.workflows>0)],
["dashboard contains donut graph",()=>assert.match(h,/class="donut"/)],
["dashboard contains ten stacked category bars",()=>assert.equal((h.match(/class="stacked"/g)||[]).length,10)],
["dashboard contains backlog category bars",()=>assert.equal((h.match(/class="proposal"/g)||[]).length,10)],
["dashboard uses semantic graph labels",()=>assert.match(h,/role="img" aria-label="100 original requirements/)],
["dashboard has metadata marked not public",()=>assert.match(h,/noindex,nofollow/)],
["dashboard is self-contained without third-party JS",()=>assert.doesNotMatch(h,/<script[\s>]|<link[\s>]|https:\/\/cdn\./i)],
["dashboard includes internal-only requirement warnings",()=>assert.match(h,/NOT IP, LPR, production approval/)],
["dashboard describes no student telemetry",()=>assert.match(h,/No student information, live telemetry/)],
["dashboard has mobile responsive styling",()=>assert.match(h,/@media\(max-width:580px\)/)],
["dashboard has exact study-course scope",()=>assert.match(h,/4 \/ 4/)],
["dashboard does not render user-account data keys",()=>assert.doesNotMatch(h,/student-progress\.v1|authToken|access_token|service_role/)],
];
let passed=0;
for(const [name,run] of checks){run();console.log("PASS v160 "+(++passed)+": "+name);}
console.log("v160 internal advanced stats: "+passed+"/"+checks.length+" passed. Checks validate code-derived counts/HTML, not production features.");
