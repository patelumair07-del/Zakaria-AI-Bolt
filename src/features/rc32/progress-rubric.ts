/** Evidence-weighted planning rubric, preserved from RC32 transition with accurate build context. */
export interface ScoreRow { id:string;title:string;weight:number;earned:number;detail:string }
export const implementation:readonly ScoreRow[]=[
 {id:'offline',title:'Core offline application and 24 routes',weight:20,earned:18,detail:'All 24 route identities have limited native candidates; exact RC31 source comparison and full functional parity remain outstanding.'},
 {id:'learning',title:'Islamic learning and Dawah workflows',weight:18,earned:16,detail:"RC40/41 Hifz practice, spacing and rotation; RC43 342 exercises; RC45 integrated adaptive planner with 1,488 isolated configurations. Integrated source, full acceptance outstanding."},
 {id:'masjid',title:'Masjid information and Salah guidance',weight:12,earned:10,detail:'RC48 personal timetable preparation and conflict-safe dated records; RC52 nine dated public website sources and searchable service gateway passed actual browser interaction tests. No authorised feed or official publishing.'},
 {id:'data',title:'Privacy, backup and recovery',weight:13,earned:12,detail:"RC42 vault rehearsal, RC45 stale-record checks and RC48 guest prayer route isolation and missing-only guarded writes implemented. Physical device recovery and full acceptance remain outstanding."},
 {id:'sources',title:'Islamic sources and safeguards',weight:12,earned:8,detail:"RC42/46 bounded transport, edition checks and citation safeguards; RC47 structured personal review workspace. Not approved scholarly knowledge or a verified live pipeline."},
 {id:'interaction',title:'Mobile experience and accessibility',weight:10,earned:9,detail:"RC52 main website-derived accessible light/dark theme and source navigation, existing focus/reading safeguards and Chromium checks at 320–1280px. Real-device and comprehensive accessibility acceptance outstanding."},
 {id:'react',title:'Maintainable React source consolidation',weight:10,earned:7,detail:"RC51 semantic light/dark identity integrated; independent exact candidate locked builds on Node 22.23.5 and 24.11.1 plus all four Chromium suites passed. Exact RC31 parity and broader consolidation remain outstanding."},
 {id:'connected',title:'Connected production services',weight:5,earned:1,detail:'Supabase staging RLS exists; real sign-in, verified AI and authorised publishing remain unproven.'}
];
export const launch:readonly ScoreRow[]=[
 {id:'permission',title:'Masjid committee authorisation',weight:20,earned:0,detail:'No institutional authorisation confirmed.'},
 {id:'identity',title:'Production identity and account isolation',weight:15,earned:2,detail:'RC49 partial staging configuration evidence: 13 public tables with RLS, owner-restricted policies and client grants on three record tables, nine synthetic read-only policy-plan inspections. Real sign-in and two-account CRUD isolation, production configuration and review remain unverified.'},
 {id:'ai',title:'Live Islamic AI and approved knowledge',weight:20,earned:0,detail:'No authorised reviewed end-to-end model/source pipeline.'},
 {id:'timetable',title:'Official timetable and publishing',weight:15,earned:0,detail:'No approved production feed or staff publishing permissions.'},
 {id:'physical',title:'Physical devices and accessibility',weight:10,earned:1,detail:'Chromium emulation exists; real Android, iOS and assistive-technology acceptance missing.'},
 {id:'deploy',title:'Locked unified React build and hosting',weight:10,earned:4,detail:'RC51 exact theme candidate passed locked Node 22/24 builds, all four local Chromium suites and bundle audits. Protected current-version hosting, deployment and operational rollback acceptance remain outstanding.'},
 {id:'privacy',title:'Privacy and backups',weight:5,earned:4,detail:'Tested local protections; operational privacy and security review outstanding.'},
 {id:'evidence',title:'Regression and rollback evidence',weight:5,earned:5,detail:'Reproducible standalone release, archive tests and rollback paths exist.'}
];
export function score(rows:readonly ScoreRow[]):number{
 if(rows.length===0)throw Error('Missing rubric');let weight=0,earned=0;const ids=new Set<string>();
 for(const row of rows){
  if(!row.id||ids.has(row.id)||!row.title.trim()||!Number.isInteger(row.weight)||!Number.isInteger(row.earned)||row.weight<=0||row.earned<0||row.earned>row.weight)throw Error('Invalid progress evidence');
  ids.add(row.id);weight+=row.weight;earned+=row.earned;
 }
 if(weight!==100)throw Error('Weights must total 100');return earned;
}
export const IP_PERCENT=score(implementation);
export const LPR_PERCENT=score(launch);

/** RC47: separate evidence coverage rubric; not the proportion of features tested. */
export const verification:readonly ScoreRow[]=[
  {
    "id": "baseline",
    "title": "Historical full-app baseline",
    "weight": 10,
    "earned": 10,
    "detail": "RC39 recorded 843 unit tests and 251 browser assertions. Not current release verification."
  },
  {
    "id": "learning",
    "title": "Isolated learning and reference logic",
    "weight": 10,
    "earned": 10,
    "detail": "RC43, RC45 and RC47 direct generated-function checks against synthetic or existing metadata; not React acceptance."
  },
  {
    "id": "transport",
    "title": "Isolated transport security",
    "weight": 10,
    "earned": 10,
    "detail": "RC46 exact blob strict TypeScript and Node stream tests; no deployed endpoint test."
  },
  {
    "id": "recovery",
    "title": "Isolated storage and recovery",
    "weight": 10,
    "earned": 10,
    "detail": "RC42 isolated vault and offline recovery checks; not real device verification."
  },
  {
    "id": "current-build",
    "title": "Current locked build and unit tests",
    "weight": 15,
    "earned": 15,
    "detail": "RC51 exact 232-file candidate passed independent npm ci, typecheck, 1436 Vitest and 16 Node tests, build and bundle audit on Node 22.23.5 and 24.11.1; GitHub-hosted runner still unresolved. Evidence is for tested candidate before this reporting update."
  },
  {
    "id": "current-browser",
    "title": "Current full Chromium acceptance",
    "weight": 15,
    "earned": 15,
    "detail": "RC52 built design candidate passed 1572 all-route, 249 Home, 84 recovery, 272 brand and 186 source-directory checks (2363 total); 165 route and 40 brand visits passed. RC51 Node 24 evidence retained separately. Physical device and deployment tests separate."
  },
  {
    "id": "identity",
    "title": "Staging identity and two-account isolation",
    "weight": 5,
    "earned": 2,
    "detail": "RC49 live catalog/grant inspection and nine synthetic-role EXPLAIN checks. Actual JWT sign-in, real two-account CRUD isolation and cross-session browser checks still outstanding."
  },
  {
    "id": "live-ai",
    "title": "Authorised live model and source retrieval",
    "weight": 5,
    "earned": 0,
    "detail": "No end-to-end staging acceptance."
  },
  {
    "id": "devices",
    "title": "Physical device and assistive technology",
    "weight": 10,
    "earned": 0,
    "detail": "Android, iOS and accessibility acceptance outstanding."
  },
  {
    "id": "parity",
    "title": "Exact original feature and storage parity",
    "weight": 5,
    "earned": 0,
    "detail": "Exact RC31 archive recovery and comparison outstanding."
  },
  {
    "id": "scholar",
    "title": "Qualified scholarly review",
    "weight": 5,
    "earned": 0,
    "detail": "Independent content review outstanding."
  }
];
export const VP_PERCENT=score(verification);
