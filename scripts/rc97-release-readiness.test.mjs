import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { evaluateRelease, RELEASE_GATES } from "../src/features/rc60/releaseGate.mjs";

const candidate = "2e9657cbbe41f6647064212736a1e0e6da1cd3f0";
const evidence = (id, status = "passed", target = candidate) => ({
  id, candidate: target, status, reference: "RC97 local evidence report", reviewedBy: "release-review"
});
const complete = () => RELEASE_GATES.map(g => evidence(g.id));

test("empty evidence fails closed and lists every release gate", () => {
  const result = evaluateRelease(candidate, []);
  assert.equal(result.documented, false);
  assert.equal(result.productionApproval, false);
  assert.equal(result.outstanding.length, RELEASE_GATES.length);
  assert.ok(result.gates.every(g => g.status === "missing"));
});

test("one passed gate does not imply overall release readiness", () => {
  const result = evaluateRelease(candidate, [evidence("build")]);
  assert.equal(result.gates.find(g => g.id === "build").status, "passed");
  assert.equal(result.documented, false);
  assert.equal(result.productionApproval, false);
});

test("failed and pending evidence remain outstanding", () => {
  const result = evaluateRelease(candidate, [
    evidence("build", "failed"), evidence("browser", "pending")
  ]);
  assert.equal(result.gates.find(g => g.id === "build").status, "failed");
  assert.equal(result.gates.find(g => g.id === "browser").status, "pending");
  assert.ok(result.outstanding.includes("build"));
  assert.ok(result.outstanding.includes("browser"));
});

test("evidence for another commit is stale, not passed", () => {
  const result = evaluateRelease(candidate, [evidence("build", "passed", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")]);
  assert.equal(result.gates.find(g => g.id === "build").status, "stale");
  assert.ok(result.outstanding.includes("build"));
});

test("a complete documented checklist still never grants production approval", () => {
  const result = evaluateRelease(candidate, complete());
  assert.equal(result.documented, true);
  assert.deepEqual(result.outstanding, []);
  assert.equal(result.productionApproval, false);
  assert.match(result.message, /explicit release-owner approval/i);
});

test("duplicate gate evidence is rejected", () => {
  assert.throws(() => evaluateRelease(candidate, [evidence("build"), evidence("build")]), /Invalid or duplicate/);
});

test("unknown gate IDs are rejected", () => {
  assert.throws(() => evaluateRelease(candidate, [evidence("deploy-everything")]), /Invalid or duplicate/);
});

test("malformed candidate SHA is rejected", () => {
  assert.throws(() => evaluateRelease("not-a-commit", []), /Invalid candidate/);
});

test("evidence with extra properties is rejected", () => {
  assert.throws(() => evaluateRelease(candidate, [{ ...evidence("build"), notes: "unreviewed" }]), /Invalid or duplicate/);
});

test("URL references are rejected so checklist entries cannot masquerade as verified links", () => {
  assert.throws(() => evaluateRelease(candidate, [{ ...evidence("build"), reference: "https://example.com" }]), /Invalid or duplicate/);
});

test("invalid reviewer identifiers are rejected", () => {
  assert.throws(() => evaluateRelease(candidate, [{ ...evidence("build"), reviewedBy: "reviewer<script>" }]), /Invalid or duplicate/);
});

test("oversized evidence inventories are rejected", () => {
  assert.throws(() => evaluateRelease(candidate, Array.from({ length: RELEASE_GATES.length + 1 }, () => evidence("build"))), /Invalid candidate/);
});

test("App route table contains only one exact branch for each reviewed route", async () => {
  const source = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
  for (const route of ["revision", "progress", "roadmap"]) {
    assert.equal(source.split("if(pathname==='/"+route+"')").length - 1, 1, route + " should have exactly one route branch");
  }
});

test("Help and encrypted backup have separate, unique application handlers", async () => {
  const source = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.equal(source.split("if(pathname==='/help')").length - 1, 1);
  assert.equal(source.split("if(pathname==='/backup')").length - 1, 1);
  assert.match(source, /<HelpPrivacyCentre\/>/);
  assert.match(source, /<RC32EncryptedBackup\/>/);
});


test("the 24 preserved RC31 route IDs are unique and each has an explicit preview destination", async () => {
  const registry = await readFile(new URL("../src/features/rc32/route-registry.ts", import.meta.url), "utf8");
  const idsBlock = registry.match(/RC31_ROUTE_IDS\s*=\s*\[([\s\S]*?)\]\s*as const/);
  assert.ok(idsBlock, "canonical RC31 route list must exist");
  const ids = [...idsBlock[1].matchAll(/"([a-z-]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, 24, "the historical route inventory must remain 24 entries");
  assert.equal(new Set(ids).size, ids.length, "canonical route IDs must not be duplicated");

  const previewBlock = registry.match(/NATIVE_PREVIEW_PATHS[^=]*=\s*\{([\s\S]*?)\n\}/);
  assert.ok(previewBlock, "explicit preview route mapping must exist");
  const mappedIds = [...previewBlock[1].matchAll(/(?:^|\n)\s*(?:"([a-z-]+)"|([a-z-]+))\s*:/g)]
    .map(match => match[1] ?? match[2]);
  for (const id of ids) assert.ok(mappedIds.includes(id), id + " must retain an explicit route destination");
});

test("every primary header navigation destination is registered or handled as the tools directory", async () => {
  const nav = await readFile(new URL("../src/data/site-nav.ts", import.meta.url), "utf8");
  const registry = await readFile(new URL("../src/features/rc32/route-registry.ts", import.meta.url), "utf8");
  const pathsBlock = registry.match(/NATIVE_PREVIEW_PATHS[^=]*=\s*\{([\s\S]*?)\n\}/);
  assert.ok(pathsBlock, "preview destination map must exist");
  const destinations = [...pathsBlock[1].matchAll(/:\s*"([^"]+)"/g)].map(match => match[1]);
  const navPaths = [...nav.matchAll(/path:\s*"([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(navPaths).size, navPaths.length, "header navigation paths must be unique");
  for (const path of navPaths) {
    if (path === "/tools") continue;
    assert.ok(destinations.includes(path), path + " must resolve through the canonical route registry");
  }
});

test("legacy URL aliases remain explicit and unknown paths do not become canonical routes", async () => {
  const registry = await readFile(new URL("../src/features/rc32/route-registry.ts", import.meta.url), "utf8");
  for (const alias of [
    'if(id==="ask")return "chat"',
    'if(id==="daily-reflection")return "daily-deen"',
    'if(id==="community")return "updates"'
  ]) assert.ok(registry.includes(alias), "missing compatibility alias: " + alias);
  assert.doesNotMatch(registry, /if\(id==="backup"\)return "help"/);
  assert.match(registry, /help:"\/help"/);
  assert.match(registry, /return isRecognisedLegacyRoute\(id\)\?id:null/);
});

test("legacy fallback verifies the exact archive before execution and keeps its iframe isolated", async () => {
  const fallback = await readFile(new URL("../src/components/RC31FallbackLauncher.tsx", import.meta.url), "utf8");
  assert.match(fallback, /ORIGINAL_RC31_SHA256="[a-f0-9]{64}"/);
  assert.match(fallback, /ORIGINAL_RC31_BYTES=1215744/);
  assert.match(fallback, /globalThis\.crypto\?\.subtle/);
  assert.match(fallback, /if\(!valid\)\{setStatus\("RC31 signature mismatch\. The file was not executed\."\);return;\}/);
  assert.match(fallback, /sandbox="allow-scripts allow-downloads"/);
  assert.doesNotMatch(fallback, /sandbox="[^"]*allow-same-origin/);
});
