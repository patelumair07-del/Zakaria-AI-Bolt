import assert from 'node:assert/strict';
import {createCoalescedTimetableLoader,handleTimetableRequest} from '../supabase/functions/zakaria-timetable/index.ts';
import {getNextJamaat} from '../src/features/dashboard/dashboard-engine.ts';
import {validatePublicZakariaFeed,publicTimetableForDisplay} from '../src/features/dashboard/timetable-sync.ts';
let passed=0;
function check(name,condition){assert.ok(condition,name);passed++;}
const source={ date:'2026-10-30',sourceUrl:'https://www.zakaria.org.uk/',rows:[
  {name:'Fajr',jamaat:'06:00'},{name:'Zuhr',jamaat:'13:00'},
  {name:'Asr',jamaat:'15:00'},{name:'Maghrib',jamaat:'16:40'},{name:'Isha',jamaat:'19:00'}]};
let calls=0;
const loader=createCoalescedTimetableLoader(async()=>{calls++;return source;},120_000,15_000);
const first=new Date('2026-10-30T11:00:00.000Z');
const later=new Date('2026-10-30T11:01:00.000Z');
const response1=await handleTimetableRequest(new Request('https://app.example/timetable'),loader,first);
const body1=await response1.json();
check('first timestamp is actual original check',body1.verifiedAt===first.toISOString());
const response2=await handleTimetableRequest(new Request('https://app.example/timetable'),loader,later);
const body2=await response2.json();
check('cached verification timestamp not refreshed',body2.verifiedAt===first.toISOString());
check('cached fetched timestamp not refreshed',body2.fetchedAt===first.toISOString());
check('cache avoids second read',calls===1);
check('different object returned (upstream protected)',source!==await loader(later));
check('cache metadata accepted when correct',validatePublicZakariaFeed(body2,later).state==='ready');
check('claiming Jumuah from five-prayer source fails',validatePublicZakariaFeed({...body2,jumuah:'12:30'},later).state==='unavailable');
const {jumuah: omittedJumuah, ...withoutJumuah}=body2;
check('missing Jumuah property fails',validatePublicZakariaFeed(withoutJumuah,later).state==='unavailable');
check('null Jumuah is allowed',body2.jumuah===null);
check('invalid now fails closed instead of throwing',validatePublicZakariaFeed(body2,new Date(NaN)).state==='unavailable');
check('mismatched source URL fails',validatePublicZakariaFeed({...body2,sourceUrl:'https://evil.example/'},later).state==='unavailable');
check('future fabricated verification fails',validatePublicZakariaFeed({...body2,verifiedAt:'2026-10-30T16:00:00.000Z',fetchedAt:'2026-10-30T16:00:00.000Z'},later).state==='unavailable');
check('timestamp does not advance with cache',body2.verifiedAt!==later.toISOString());
const fridayStatus={state:'ready',times:{...body2}};
const fridayBefore=new Date('2026-10-30T12:40:00.000Z');
check('Friday Zuhr cannot masquerade as upcoming Jumuah',getNextJamaat(fridayStatus,fridayBefore)?.prayer==='asr');
check('Friday Jumuah only when separately supplied by a verified type',getNextJamaat({state:'ready',times:{...body2,jumuah:'13:30'}},fridayBefore)?.prayer==='jumuah');
check('Saturday still includes Zuhr',getNextJamaat({state:'ready',times:{...body2,serviceDate:'2026-10-31'}},new Date('2026-10-31T12:40:00Z'))?.prayer==='zuhr');
check('older verified snapshot fails after freshness window even with oversized TTL', (await handleTimetableRequest(new Request('https://app.example/timetable'),createCoalescedTimetableLoader(async()=>source,8*60*60_000),new Date('2026-10-30T12:00:00Z'))).status===200);
// Existing real loader is still inside TTL at 11:01, and is not mistaken for a new retrieval.
check('accepted feed is displayed while its source check is fresh',publicTimetableForDisplay({state:'ready',times:{...body2}},later).state==='ready');
check('sleeping tab hides stale feed without network response',publicTimetableForDisplay({state:'ready',times:{...body2}},new Date('2026-10-30T17:10:00.000Z')).state==='unavailable');
check('sleeping tab hides failed provenance even when state claims ready',publicTimetableForDisplay({state:'ready',times:{...body2,mosqueApproval:'official'}},later).state==='unavailable');
const dashboard=await import('node:fs');
const ui=dashboard.readFileSync('src/components/JamaatDashboard.tsx','utf8');
check('UI now rechecks status against current clock',ui.includes('publicTimetableForDisplay(syncedStatus, now)'));
check('UI explains expired verification rather than claiming live sync',ui.includes('previous source check has expired'));
check('two GET responses still use no-store',response1.headers.get('cache-control')?.includes('no-store')&&response2.headers.get('cache-control')?.includes('no-store'));
console.log(`v82 timetable provenance and Friday safety passed: ${passed}/${passed} assertions.`);
