import {implementation,launch,IP_PERCENT,LPR_PERCENT} from "../rc32/progress-rubric";
export type TargetGate={metric:"IP"|"LPR";id:string;points:number;title:string;evidence:string};
export const HISTORICAL_BASELINE={IP:69,LPR:10} as const;
export const BASELINE={IP:85,LPR:19} as const;
export const TARGET={IP:90,LPR:50} as const;
export const TARGET_GATES:readonly TargetGate[]=[
  {
    "metric": "IP",
    "id": "offline",
    "points": 1,
    "title": "Canonical route parity",
    "evidence": "Recover the exact RC31 archive; compare every original route, controls, and storage contract. Record independent feature parity acceptance. Intermediate allocation reduced by one to accommodate verified RC51 React consolidation; ultimate full parity still required."
  },
  {
    "metric": "IP",
    "id": "connected",
    "points": 1,
    "title": "Staging service integration",
    "evidence": "Prove authenticated staging sessions and safe failure behaviour with real integration evidence."
  },
  {metric:"IP",id:"sources",points:1,title:"Reviewed knowledge pipeline",evidence:"Verify authorised editorial and source review workflows against qualified reviewers and approved sample content."},
  {metric:"IP",id:"react",points:2,title:"Unified React consolidation",evidence:"Complete missing native interactions, remove duplicate implementation only after parity evidence, verify reproducible builds and accessibility."},
  {
    "metric": "LPR",
    "id": "identity",
    "points": 6,
    "title": "Account security acceptance",
    "evidence": "RC62 synthetic browser acceptance completed. Remaining: dedicated confirmed test accounts, bidirectional live RLS CRUD isolation, forged-owner rejection and live cross-session privacy."
  },
  {
    "metric": "LPR",
    "id": "ai",
    "points": 10,
    "title": "Reviewed live AI acceptance",
    "evidence": "Explicitly authorised staging provider with validated source pipeline, cost limits, negative tests and qualified review; no unverified fatwas."
  },
  {
    "metric": "LPR",
    "id": "timetable",
    "points": 5,
    "title": "Authorised source integration",
    "evidence": "Obtain permission to use an official timetable or publish a test feed; demonstrate provenance, effective dates and stale-data handling."
  },
  {
    "metric": "LPR",
    "id": "physical",
    "points": 4,
    "title": "Device acceptance",
    "evidence": "Document physical Android and iOS checks, screen-reader/keyboard checks, zoom, touch and real network conditions."
  },
  {
    "metric": "LPR",
    "id": "deploy",
    "points": 5,
    "title": "Verified unified build and private hosting",
    "evidence": "RC59 dual-runtime reproducible build and partial updated Chromium acceptance passed. Remaining: authorised restricted exact-commit hosting, full browser acceptance, deployment rollback and immutable release evidence."
  },
  {
    "metric": "LPR",
    "id": "privacy",
    "points": 1,
    "title": "Operational privacy review",
    "evidence": "Review collection, retention, account isolation, backup coverage, deletion and documented incident response."
  }
];
export function validateTargetPath(){
 const result={IP:IP_PERCENT,LPR:LPR_PERCENT};
 if(result.IP!==BASELINE.IP||result.LPR!==BASELINE.LPR)throw Error("Milestone baseline changed; re-review target allocations.");
 for(const metric of ["IP","LPR"] as const){
  const rubric=metric==="IP"?implementation:launch;
  const seen=new Set<string>();
  for(const gate of TARGET_GATES.filter(g=>g.metric===metric)){
   const row=rubric.find(r=>r.id===gate.id);
   if(!row||seen.has(gate.id)||!Number.isInteger(gate.points)||gate.points<=0||row.earned+gate.points>row.weight)throw Error("Invalid target milestone.");
   seen.add(gate.id);result[metric]+=gate.points;
  }
  if(result[metric]!==TARGET[metric])throw Error("Target allocation does not match goal.");
 }
 return result;
}
