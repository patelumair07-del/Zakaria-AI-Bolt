/** Evidence-weighted planning rubric, preserved from RC32 transition with accurate build context. */
export interface ScoreRow { id:string;title:string;weight:number;earned:number;detail:string }
export const implementation:readonly ScoreRow[]=[
 {id:'offline',title:'Core offline application and 24 routes',weight:20,earned:18,detail:'Standalone RC31 preserved; several journeys remain prototypes. All 24 routes have not migrated into this React app.'},
 {id:'learning',title:'Islamic learning and Dawah workflows',weight:18,earned:14,detail:'Study sessions, revision, Dawah preparation and calendars exist; not complete course delivery.'},
 {id:'masjid',title:'Masjid information and Salah guidance',weight:12,earned:8,detail:'Official links and personal planner exist; no authorised live timetable feed.'},
 {id:'data',title:'Privacy, backup and recovery',weight:13,earned:10,detail:'Encrypted local exports and strict validation exist; real-device recovery requires acceptance.'},
 {id:'sources',title:'Islamic sources and safeguards',weight:12,earned:6,detail:'Source-link gates and contracts exist. Reviewed scholarly knowledge remains incomplete.'},
 {id:'interaction',title:'Mobile experience and accessibility',weight:10,earned:8,detail:'Touch and reduced-motion tests exist in browser emulation, not physical devices.'},
 {id:'react',title:'Maintainable React source consolidation',weight:10,earned:4,detail:'Existing Bolt app and native tools pass CI. RC32 transition and canonical 24-route parity remain unfinished.'},
 {id:'connected',title:'Connected production services',weight:5,earned:1,detail:'Supabase staging RLS exists; real sign-in, verified AI and authorised publishing remain unproven.'}
];
export const launch:readonly ScoreRow[]=[
 {id:'permission',title:'Masjid committee authorisation',weight:20,earned:0,detail:'No institutional authorisation confirmed.'},
 {id:'identity',title:'Production identity and account isolation',weight:15,earned:0,detail:'Two-user live RLS isolation not verified; staging has no test users.'},
 {id:'ai',title:'Live Islamic AI and approved knowledge',weight:20,earned:0,detail:'No authorised reviewed end-to-end model/source pipeline.'},
 {id:'timetable',title:'Official timetable and publishing',weight:15,earned:0,detail:'No approved production feed or staff publishing permissions.'},
 {id:'physical',title:'Physical devices and accessibility',weight:10,earned:1,detail:'Chromium emulation exists; real Android, iOS and assistive-technology acceptance missing.'},
 {id:'deploy',title:'Locked unified React build and hosting',weight:10,earned:0,detail:'The Bolt app now builds under CI, but the unified 24-route application has not been built or released.'},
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
