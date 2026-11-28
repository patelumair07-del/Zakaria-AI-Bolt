import assert from "node:assert/strict";
import { RELEASE_GATES, evaluateRelease } from "../src/features/rc60/releaseGate.mjs";

const candidate = "a".repeat(40);
const otherCandidate = "b".repeat(40);
const empty = evaluateRelease(candidate, []);
assert.equal(RELEASE_GATES.length, 12);
assert.equal(new Set(RELEASE_GATES.map(gate => gate.id)).size, 12);
assert.equal(empty.documented, false);
assert.equal(empty.productionApproval, false);
assert.equal(empty.outstanding.length, 12);
assert.ok(empty.gates.every(gate => gate.status === "missing"));

const first = RELEASE_GATES[0];
const partial = evaluateRelease(candidate, [{
  id: first.id, candidate, status: "passed",
  reference: "ci-run-123", reviewedBy: "Independent QA",
}]);
assert.equal(partial.gates[0].status, "passed");
assert.equal(partial.outstanding.length, 11);
assert.equal(partial.documented, false);
assert.equal(partial.productionApproval, false);

const stale = evaluateRelease(candidate, [{
  id: first.id, candidate: otherCandidate, status: "passed",
  reference: "old-ci-run-123", reviewedBy: "Independent QA",
}]);
assert.equal(stale.gates[0].status, "stale");
assert.equal(stale.outstanding.length, 12);

assert.throws(() => evaluateRelease("not-a-commit", []), /Invalid candidate/);
assert.throws(() => evaluateRelease(candidate, [
  {id:first.id,candidate,status:"passed",reference:"run-1",reviewedBy:"QA"},
  {id:first.id,candidate,status:"passed",reference:"run-2",reviewedBy:"QA"},
]), /Invalid or duplicate evidence/);
assert.throws(() => evaluateRelease(candidate, [{
  id:first.id,candidate,status:"passed",reference:"https://example.com",reviewedBy:"QA",
}]), /Invalid or duplicate evidence/);

console.log("RC98 launch readiness: 12 gates fail closed; 15 assertions passed");
