/** Evidence-weighted planning rubric, preserved from RC32 transition with accurate build context. */
export interface ScoreRow { id:string;title:string;weight:number;earned:number;detail:string }
export const implementation:readonly ScoreRow[]=[
 {id:'offline',title:'Core offline application and 24 routes',weight:20,earned:18,detail:'All 24 route identities have limited native candidates; exact RC31 source comparison and full functional parity remain outstanding.'},
 {id:'learning',title:'Islamic learning and Dawah workflows',weight:18,earned:17,detail:"RC59 exact candidate: RC54 review, RC55 portfolio and RC58 follow-up/encrypted transfer Chromium suites passed 246 assertions; actual integrated application tests passed. Teacher review, physical devices and original parity remain outstanding."},
 {id:'masjid',title:'Masjid information and Salah guidance',weight:12,earned:10,detail:'RC48 personal timetable preparation and conflict-safe dated records; RC52 nine dated public website sources and searchable service gateway passed actual browser interaction tests. No authorised feed or official publishing.'},
 {id:'data',title:'Privacy, backup and recovery',weight:13,earned:12,detail:"RC42 vault rehearsal, RC45 stale-record checks and RC48 guest prayer route isolation and missing-only guarded writes implemented. Physical device recovery and full acceptance remain outstanding."},
 {id:'sources',title:'Islamic sources and safeguards',weight:12,earned:9,detail:"RC59 actual application tests and RC56/57 Chromium suites passed 156 assertions for editorial intake, approved-only retrieval, reference validation and local source assistant. Approved content and live model/source pipeline remain outstanding."},
 {id:'interaction',title:'Mobile experience and accessibility',weight:10,earned:9,detail:"RC52 main website-derived accessible light/dark theme and source navigation, existing focus/reading safeguards and Chromium checks at 320–1280px. Real-device and comprehensive accessibility acceptance outstanding."},
 {id:'react',title:'Maintainable React source consolidation',weight:10,earned:7,detail:"RC51 semantic light/dark identity integrated; independent exact candidate locked builds on Node 22.23.5 and 24.11.1 plus all four Chromium suites passed. Exact RC31 parity and broader consolidation remain outstanding."},
 {id:'connected',title:'Connected production services',weight:5,earned:3,detail:'RC62 default-off account lifecycle and encrypted cloud backup/recovery are implemented and passed actual application integration and synthetic two-account Chromium acceptance. Real JWT sign-in, server CRUD acceptance, live AI and authorised publishing remain unproven.'}
];
export const launch:readonly ScoreRow[]=[
 {id:'permission',title:'Masjid committee authorisation',weight:20,earned:0,detail:'No institutional authorisation confirmed.'},
 {id:'identity',title:'Production identity and account isolation',weight:15,earned:4,detail:'RC49/61 live catalog and grant checks; RC62 tested account lifecycle, owner-bound vault transport, logout clearing and foreign-response rejection in actual Chromium with synthetic accounts. Two additional engineering points, not real JWT or server CRUD certification. Production identity review remains outstanding.'},
 {id:'ai',title:'Live Islamic AI and approved knowledge',weight:20,earned:0,detail:'No authorised reviewed end-to-end model/source pipeline.'},
 {id:'timetable',title:'Official timetable and publishing',weight:15,earned:0,detail:'No approved production feed or staff publishing permissions.'},
 {id:'physical',title:'Physical devices and accessibility',weight:10,earned:1,detail:'Chromium emulation exists; real Android, iOS and assistive-technology acceptance missing.'},
 {id:'deploy',title:'Locked unified React build and hosting',weight:10,earned:5,detail:'RC59 exact candidate passed both locked Node builds, 1839 tests per runtime and bundle audits; all five output files byte-identical across Node 22/24. Existing preview-lab protection and a historical rollback candidate observed via hosting metadata. Additional partial credit for reproducibility only; no current protected deployment or rollback rehearsal certified.'},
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
    "detail": "RC62 exact 302-file candidate a4aca061 passed locked install, TypeScript, 1843 Vitest and 27 Node tests, production build and bundle credential audit on Node 24. RC59 dual-runtime byte reproducibility remains historical; current Node 22 and GitHub CI rerun outstanding."
  },
  {
    "id": "current-browser",
    "title": "Current full Chromium acceptance",
    "weight": 15,
    "earned": 15,
    "detail": "RC62 application candidate a4aca061 passed all 12 offline Chromium suites (2891 assertions) and synthetic two-account suite (126 assertions); historical guide selector fixed and rerun. Reporting-patch typecheck and targeted tests passed. Actual physical device, live identity and protected deployment remain outstanding."
  },
  {
    "id": "identity",
    "title": "Staging identity and two-account isolation",
    "weight": 5,
    "earned": 3,
    "detail": "RC49/61 live catalog and grant inspection plus RC62 actual six-configuration synthetic two-account Chromium acceptance. Actual JWT sign-in, live CRUD isolation and production sign-off remain outstanding."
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
