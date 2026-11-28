[Reading 84 lines from start (total: 84 lines, 0 remaining)]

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

[executed on device: penguin (fbe76812-4cca-4d50-814b-440b38dbdd7f)]