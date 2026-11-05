/** Developer-only, source-derived Zakaria AI progress bars.
 * Do not mount in the public React app. No network, secrets or telemetry.
 * Requirement linkage is NOT feature completion, and source checks do not
 * certify Islamic authenticity, operational auth or a live deployment.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = path => readFileSync(resolve(root, path), "utf8");
const original = JSON.parse(read("PROJECT_VISION_100.json")).features;
const extension = JSON.parse(read("PROJECT_VISION_220.json")).items;
const statusCounts = original.reduce((acc, feature) => {
  acc[feature.status] = (acc[feature.status] || 0) + 1;
  return acc;
}, {});
const nav = read("src/features/navigation/main-pages.ts");
const pageIds = [...nav.matchAll(/\{ id: "([^"]+)", label: /g)].map(m => m[1]);
const storage = read("src/features/student/progress-storage.ts");
const trackSource = storage.match(/STUDY_PROGRESS_TRACKS:[^\n]*=\s*\[([^\]]+)\]/);
assert.ok(trackSource, "Four tracked course identifiers must be declared");
const tracks = [...trackSource[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
assert.equal(original.length, 100, "Original requirement register changed; review counts");
assert.equal(extension.length, 120, "Extended proposal register changed; review counts");
assert.ok(original.every(x => ["linked-page", "official-source", "planned"].includes(x.status)),
  "Unexpected original requirement status; review classification first");
assert.ok(extension.every(x => x.status === "proposed"),
  "Extended feature incorrectly described as delivered");
assert.equal(new Set([...original, ...extension].map(x=>x.id)).size,220,
  "Duplicate tracked requirement IDs");
assert.equal(pageIds.length, 7, "Seven primary pages should have a distinct nav declaration");
assert.equal(new Set(pageIds).size,7);
assert.deepEqual(tracks, ["hifz", "alim", "sanatayn", "foundations"]);
assert.equal((statusCounts["linked-page"]||0)+(statusCounts["official-source"]||0)+(statusCounts.planned||0),100);
const bar = (completed,total) => {
  const cells=20,filled=Math.round(completed*cells/total);
  return "█".repeat(filled)+"░".repeat(cells-filled);
};
const rows=[
  ["Original requirements with a linked page (NOT complete)",statusCounts["linked-page"]||0,100],
  ["Original requirements pointing to an official link",statusCounts["official-source"]||0,100],
  ["Original requirements still marked planned",statusCounts.planned||0,100],
  ["Primary route declarations",pageIds.length,7],
  ["Independent course identifiers",tracks.length,4],
  ["Course practice checkbox slots in schema",tracks.length*3,12],
  ["Additional proposals correctly registered (NOT shipped)",extension.length,120],
];
const out=[
  "# Zakaria AI | Internal advanced development statistics",
  "",
  "Generated from checked-in scope registers and navigation/storage source, not from guesses.",
  "",
  "| Measured coverage | Progress bar | Count |",
  "| --- | --- | ---: |",
  ...rows.map(([label,done,total])=>"| "+label+" | "+bar(done,total)+" | "+done+"/"+total+" |"),
  "",
  "**Definitions:** linked-page means a related navigation destination exists, not that a complete working feature was verified. ",
  "The 120 extensions are proposals only. The 12 checkbox slots are an opt-in data schema, not completed student tasks.",
  "",
  "**IP:** Overall Implementation Progress is not currently measurable as a reliable percentage without individually verified feature acceptance results.",
  "**LPR:** Production Launch Readiness is not a measured percentage. Build and browser checks differ from editorial approval, real-account staging, mosque approval and publication.",
  "",
  "This developer report is deliberately NOT imported by the homepage and exposes no private account values.",
];
console.log(out.join("\n"));
