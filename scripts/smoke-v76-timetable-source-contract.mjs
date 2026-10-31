import assert from 'node:assert/strict';
import { resolvePublicTimetableEndpoint, validatePublicZakariaFeed, synchronizeTimetable } from '../src/features/dashboard/timetable-sync.ts';
import { timetableToDashboard } from '../supabase/functions/zakaria-timetable/index.ts';

const now = new Date('2026-10-28T13:00:00.000Z');
const valid = {
  serviceDate: '2026-10-28',
  sourceLabel: 'APPROVED BY THE MOSQUE!', // this untrusted label must never survive
  sourceUrl: 'https://www.zakaria.org.uk/',
  evidenceKind: 'parsed-public-website-table',
  mosqueApproval: 'not-confirmed',
  verifiedAt: '2026-10-28T12:50:00.000Z',
  fetchedAt: '2026-10-28T12:55:00.000Z',
  fajr: '06:00', zuhr: '13:15', asr: '16:00', maghrib: '17:40', isha: '19:00', jumuah: null,
};
let count = 0;
const check = (label, okay) => { assert.ok(okay, label); count++; console.log('PASS',label); };
const ready = validatePublicZakariaFeed(valid, now);
check('complete source-attested timetable is accepted', ready.state === 'ready');
check('client regenerates source label rather than trusting feed claim', ready.state === 'ready' && !ready.times.sourceLabel.includes('APPROVED') && ready.times.sourceLabel.includes('not confirmed'));
check('exact allowlisted source retained for safe link', ready.state === 'ready' && ready.times.sourceUrl === 'https://www.zakaria.org.uk/');
check('second separately allowlisted source accepted', validatePublicZakariaFeed({ ...valid, sourceUrl:'https://www.zakariamasjid.org.uk/' }, now).state === 'ready');
for (const sourceUrl of ['https://zakaria.org.uk.attacker.test/', 'https://www.zakaria.org.uk.attacker.test/', 'http://www.zakaria.org.uk/', 'https://www.zakaria.org.uk/?a=1', 'https://www.zakaria.org.uk/#fragment', 'https://www.zakaria.org.uk@evil.test/', 'https://www.zakaria.org.uk/a', '']) {
  check(`reject unapproved source URL ${sourceUrl || '(empty)'}`,validatePublicZakariaFeed({ ...valid, sourceUrl }, now).state === 'unavailable');
}
check('missing source URL fails', validatePublicZakariaFeed({ ...valid, sourceUrl:undefined }, now).state === 'unavailable');
check('missing evidence kind fails', validatePublicZakariaFeed({ ...valid, evidenceKind:undefined }, now).state === 'unavailable');
check('forged approval claim fails', validatePublicZakariaFeed({ ...valid, mosqueApproval:'confirmed' }, now).state === 'unavailable');
check('stale structural check is rejected', validatePublicZakariaFeed({ ...valid, verifiedAt:'2026-10-27T05:00:00.000Z' }, now).state === 'unavailable');
check('large gap between claimed check and fetch rejected', validatePublicZakariaFeed({ ...valid, verifiedAt:'2026-10-28T12:00:00.000Z' }, now).state === 'unavailable');
check('timezone-less verification rejected', validatePublicZakariaFeed({ ...valid, verifiedAt:'2026-10-28T12:50:00' }, now).state === 'unavailable');
check('timezone-offset verification rejected', validatePublicZakariaFeed({ ...valid, verifiedAt:'2026-10-28T13:50:00+01:00' }, now).state === 'unavailable');
check('reversed check timestamps rejected', validatePublicZakariaFeed({ ...valid, verifiedAt:'2026-10-28T12:59:00.000Z' }, now).state === 'unavailable');
check('invalid wall time rejected', validatePublicZakariaFeed({ ...valid, asr:'25:12' }, now).state === 'unavailable');
check('yesterday date rejected', validatePublicZakariaFeed({ ...valid, serviceDate:'2026-10-27' }, now).state === 'ready' ? false : true);
check('raw non-object rejected', validatePublicZakariaFeed([], now).state === 'unavailable');
const origin='https://example.supabase.co/';
check('uses project-owned HTTPS function path', resolvePublicTimetableEndpoint(origin) === 'https://example.supabase.co/functions/v1/zakaria-timetable');
check('accepts identical explicit function endpoint', resolvePublicTimetableEndpoint(origin,'https://example.supabase.co/functions/v1/zakaria-timetable') === 'https://example.supabase.co/functions/v1/zakaria-timetable');
check('rejects cross-project override', resolvePublicTimetableEndpoint(origin, 'https://evil.supabase.co/functions/v1/zakaria-timetable') === '');
check('rejects lookalike subdomain override', resolvePublicTimetableEndpoint(origin, 'https://example.supabase.co.attacker.test/functions/v1/zakaria-timetable') === '');
check('rejects query-parameter override', resolvePublicTimetableEndpoint(origin, 'https://example.supabase.co/functions/v1/zakaria-timetable?unsafe=true') === '');
check('rejects non-TLS origin', resolvePublicTimetableEndpoint('http://example.supabase.co/') === '');
check('rejects origin with username', resolvePublicTimetableEndpoint('https://user@example.supabase.co/') === '');
check('rejects origin with path', resolvePublicTimetableEndpoint('https://example.supabase.co/auth/v1/') === '');
check('rejects origin with nonstandard port', resolvePublicTimetableEndpoint('https://example.supabase.co:8443/') === '');
check('rejects opaque override', resolvePublicTimetableEndpoint(origin,'javascript:alert(1)') === '');
check('rejects invalid override type', resolvePublicTimetableEndpoint(origin,123) === '');
const fakePrayer = {date:'2026-10-28', sourceUrl:'https://www.zakaria.org.uk/', rows: ['fajr','zuhr','asr','maghrib','isha'].map(name=>({name,jamaat:'12:05',begins:'12:00'}))};
const converted=timetableToDashboard(fakePrayer,now);
check('edge includes evidence kind in response', converted?.evidenceKind==='parsed-public-website-table');
check('edge declares unconfirmed mosque approval', converted?.mosqueApproval==='not-confirmed');
check('edge response passes strict browser contract', validatePublicZakariaFeed(converted, now).state === 'ready');
const originalFetch=globalThis.fetch;
const originalWindow=globalThis.window;
const store=new Map();
try {
  globalThis.window={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}};
  globalThis.fetch=async()=>new Response(JSON.stringify(valid),{status:200,headers:{'content-type':'application/json'}});
  const synced=await synchronizeTimetable('https://example.supabase.co/functions/v1/zakaria-timetable',now);
  check('strict payload reaches live dashboard', synced.syncSource==='live_api' && synced.status.state==='ready');
  check('new cache version is populated',store.has('zakaria_timetable_snapshot_v3'));
  globalThis.fetch=async()=>{throw Error('offline')};
  const cached=await synchronizeTimetable('https://example.supabase.co/functions/v1/zakaria-timetable',now);
  check('new attested cache is used only for same day',cached.syncSource==='local_cache' && cached.status.state==='ready');
  store.set('zakaria_timetable_snapshot_v3',JSON.stringify({version:3,endpoint:'https://example.supabase.co/functions/v1/zakaria-timetable',savedAt:now.toISOString(),times:{...valid,sourceUrl:'https://evil.test/'}}));
  check('forged cached provenance is rejected', (await synchronizeTimetable('https://example.supabase.co/functions/v1/zakaria-timetable',now)).syncSource==='unavailable');
  store.set('zakaria_timetable_snapshot_v3',' '.repeat(9000));
  check('oversized local cache fails closed',(await synchronizeTimetable('https://example.supabase.co/functions/v1/zakaria-timetable',now)).syncSource==='unavailable');
  store.clear();
  globalThis.fetch=async()=>new Response(JSON.stringify({...valid, sourceUrl:'https://evil.test/'}),{status:200,headers:{'content-type':'application/json'}});
  check('unapproved live source rejected',(await synchronizeTimetable('https://example.supabase.co/functions/v1/zakaria-timetable',now)).syncSource==='unavailable');
  globalThis.fetch=async()=>new Response(JSON.stringify(valid),{status:200,headers:{'content-type':'text/html'}});
  check('JSON disguised as HTML is rejected',(await synchronizeTimetable('https://example.supabase.co/functions/v1/zakaria-timetable',now)).syncSource==='unavailable');

} finally {globalThis.fetch=originalFetch; if(originalWindow===undefined) delete globalThis.window; else globalThis.window=originalWindow;}
check('invalid clock fails closed without throwing',(await synchronizeTimetable('https://example.supabase.co/functions/v1/zakaria-timetable',new Date(NaN))).syncSource==='unavailable');
console.log(`v76 timetable source contract passed: ${count}/${count} assertions.`);
