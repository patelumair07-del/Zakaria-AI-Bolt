import assert from "node:assert/strict";
import {test} from "node:test";
import {createAttemptGate} from "../src/features/rc61/attemptGate.mjs";
test("single request, cancellation and stale completion isolation",()=>{
 const g=createAttemptGate();
 for(let i=0;i<1000;i++){
  const a=g.begin();assert.equal(g.valid(a),true);assert.throws(()=>g.begin());g.cancel();assert.equal(a.controller.signal.aborted,true);
  const b=g.begin();g.finish(a);assert.equal(g.valid(a),false);assert.equal(g.valid(b),true);assert.equal(g.busy(),true);
  g.finish(b);assert.equal(g.busy(),false);g.cancel();
 }
});
test("abort listeners cannot invalidate a replacement",()=>{
 const g=createAttemptGate(),a=g.begin();let b;
 a.controller.signal.addEventListener("abort",()=>{b=g.begin()});
 g.cancel();g.finish(a);assert.equal(g.valid(b),true);g.cancel();assert.equal(b.controller.signal.aborted,true);
});
