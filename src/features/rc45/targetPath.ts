import {implementation,launch,IP_PERCENT,LPR_PERCENT} from "../rc32/progress-rubric";
export type TargetGate={metric:"IP"|"LPR";id:string;points:number;title:string;evidence:string};
export const BASELINE={IP:69,LPR:10} as const;
export const TARGET={IP:85,LPR:50} as const;
export const TARGET_GATES:readonly TargetGate[]=[
  {
    "metric": "IP",
    "id": "offline",
    "points": 2,
    "title": "Canonical route parity",
    "evidence": "Recover the exact RC31 archive; compare every original route, controls, and storage contract. Record independent feature parity acceptance."
  },
  {
    "metric": "IP",
    "id": "learning",
    "points": 3,
    "title": "Integrated learning systems",
    "evidence": "Pass end-to-end adaptive study, Hifz, Alimiyyah, Arabic and Dawah task workflows with preservation of existing records; obtain appropriate educational review."
  },
  {
    "metric": "IP",
    "id": "masjid",
    "points": 2,
    "title": "Reliable masjid information",
    "evidence": "Establish source ownership, accurate manual-entry provenance and authorised timetable integration; do not label personal records as official."
  },
  {
    "metric": "IP",
    "id": "data",
    "points": 2,
    "title": "Storage and recovery",
    "evidence": "Run full browser recovery, concurrency and malformed-input tests across supported records and real devices."
  },
  {
    "metric": "IP",
    "id": "sources",
    "points": 3,
    "title": "Source integrity",
    "evidence": "Verify exact reference/edition provenance, uncertainty handling, reviewed content and adversarial retrieval tests."
  },
  {
    "metric": "IP",
    "id": "interaction",
    "points": 1,
    "title": "Mobile and accessible interaction",
    "evidence": "Pass responsive keyboard, focus, Arabic reading direction and zoom checks; resolve all blocking usability defects."
  },
  {
    "metric": "IP",
    "id": "react",
    "points": 2,
    "title": "Unified application build",
    "evidence": "Successful locked Node 22/24 installation, TypeScript, unit tests, production build and all-route acceptance on the same commit."
  },
  {
    "metric": "IP",
    "id": "connected",
    "points": 1,
    "title": "Staging service integration",
    "evidence": "Prove authenticated staging sessions and safe failure behaviour with real integration evidence."
  },
  {
    "metric": "LPR",
    "id": "identity",
    "points": 10,
    "title": "Account security acceptance",
    "evidence": "Dedicated confirmed test accounts; run both directions of RLS isolation, forged-owner rejection, sign-out and cross-session privacy tests."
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
    "points": 10,
    "title": "Verified unified build and private hosting",
    "evidence": "Restore build and browser gates, establish authorised restricted staging deployment, verify rollback and record immutable release evidence."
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
