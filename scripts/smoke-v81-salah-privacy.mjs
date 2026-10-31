import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { londonDay, recentLondonDays, emptySalahLedger, parseSalahLedger, updateSalahLedger, serialiseSalahLedger, salahStorageKey, trackedCount, SALAH_IDS } from '../src/features/salah-tracker/ledger.ts';

let passed = 0;
const check = (fn) => { fn(); passed++; };
const now = new Date('2026-10-28T20:00:00.000Z');
const today = '2026-10-28';
const yesterday = '2026-10-27';
check(() => assert.equal(londonDay(now), today));
check(() => assert.equal(londonDay(new Date('2026-07-01T23:30:00Z')), '2026-07-02'));
check(() => assert.equal(londonDay(new Date('2026-03-29T00:30:00Z')), '2026-03-29'));
check(() => assert.equal(londonDay(new Date('2026-03-29T23:30:00Z')), '2026-03-30'));
check(() => assert.equal(londonDay(new Date('2026-10-25T00:30:00Z')), '2026-10-25'));
check(() => assert.equal(londonDay(new Date('2026-10-25T01:30:00Z')), '2026-10-25'));
check(() => assert.equal(londonDay(new Date('2026-10-25T23:30:00Z')), '2026-10-25'));
check(() => assert.throws(() => londonDay(new Date('invalid'))));
check(() => assert.deepEqual(recentLondonDays(now), ['2026-10-28','2026-10-27','2026-10-26','2026-10-25','2026-10-24','2026-10-23','2026-10-22']));
check(() => assert.deepEqual(recentLondonDays(new Date('2026-01-01T14:00:00Z'), 3), ['2026-01-01','2025-12-31','2025-12-30']));
check(() => assert.deepEqual(recentLondonDays(new Date('2026-03-30T14:00:00Z'), 3), ['2026-03-30','2026-03-29','2026-03-28']));
for (const count of [0, 8, -1, 1.5, Infinity]) check(() => assert.throws(() => recentLondonDays(now, count)));
check(() => assert.equal(parseSalahLedger(null, now), null));
check(() => assert.equal(parseSalahLedger('', now), null));
check(() => assert.equal(parseSalahLedger('[]', now), null));
check(() => assert.equal(parseSalahLedger('not json', now), null));
check(() => assert.equal(parseSalahLedger('{}', now), null));
check(() => assert.equal(parseSalahLedger(' '.repeat(4097), now), null));
const fresh = emptySalahLedger();
check(() => assert.deepEqual(parseSalahLedger(JSON.stringify(fresh), now), fresh));
check(() => assert.deepEqual(SALAH_IDS, ['fajr','dhuhr','asr','maghrib','isha']));
const invalid = [
  {version:2, enabled:true, days:{}},
  {version:1, enabled:false, days:{}},
  {version:1, enabled:true, days:[]},
  {version:1, enabled:true, days:null},
  {version:1, enabled:true, days:{'2026-10-28':'fajr'}},
  {version:1, enabled:true, days:{'2026-10-28':[4]}},
  {version:1, enabled:true, days:{'2026-10-28':['fajr','fajr']}},
  {version:1, enabled:true, days:{'2026-10-28':['wrong']}},
  {version:1, enabled:true, days:{'2026-10-28':['fajr','dhuhr','asr','maghrib','isha','fajr']}},
  {version:1, enabled:true, days:{'2026-99-28':[]}},
  {version:1, enabled:true, days:{'2026-02-30':[]}},
  {version:1, enabled:true, days:{'bad':[]}},
  {version:1, enabled:true, days:Object.fromEntries(Array.from({length:8},(_,i)=>[`2026-10-${String(21+i).padStart(2,'0')}`, []]))},
];
for (const obj of invalid) check(() => assert.equal(parseSalahLedger(JSON.stringify(obj), now), null));
check(() => assert.deepEqual(parseSalahLedger(JSON.stringify({version:1,enabled:true,days:{'2026-10-20':['fajr'],'2026-10-28':['isha']} }), now)?.days, {'2026-10-28':['isha']}));
check(() => assert.deepEqual(parseSalahLedger(JSON.stringify({version:1,enabled:true,days:{'2026-10-29':['fajr']} }), now)?.days, {}));
check(() => assert.deepEqual(parseSalahLedger(JSON.stringify({version:1,enabled:true,days:{'2026-10-28':['isha','fajr']} }), now)?.days[today], ['fajr','isha']));
const once = updateSalahLedger(fresh, today, 'fajr', true, now);
check(() => assert.deepEqual(once.days, {[today]:['fajr']}));
check(() => assert.deepEqual(fresh.days, {}));
check(() => assert.equal(trackedCount(once, today), 1));
check(() => assert.equal(trackedCount(once, yesterday), 0));
const twice = updateSalahLedger(once, today, 'fajr', true, now);
check(() => assert.deepEqual(twice.days[today], ['fajr']));
const withOther = updateSalahLedger(twice, yesterday, 'isha', true, now);
check(() => assert.deepEqual(withOther.days[yesterday], ['isha']));
const removed = updateSalahLedger(withOther, today, 'fajr', false, now);
check(() => assert.equal(Object.hasOwn(removed.days, today), false));
check(() => assert.deepEqual(removed.days[yesterday], ['isha']));
check(() => assert.deepEqual(parseSalahLedger(serialiseSalahLedger(withOther, now), now), withOther));
for (const day of ['2026-10-29','2026-10-21','2026-00-00']) check(() => assert.throws(() => updateSalahLedger(fresh, day, 'fajr', true, now)));
check(() => assert.throws(() => updateSalahLedger(fresh, today, 'unknown', true, now)));
check(() => assert.throws(() => updateSalahLedger(fresh, today, 'fajr', 'yes', now)));
check(() => assert.throws(() => serialiseSalahLedger({version:2, enabled:true, days:{}}, now)));
check(() => assert.equal(salahStorageKey(null), 'zakaria-ai.salah.private.v1.guest'));
check(() => assert.equal(salahStorageKey('4A6D1283-16C1-44A1-99FF-AABEA20391D2'), 'zakaria-ai.salah.private.v1.4a6d1283-16c1-44a1-99ff-aabea20391d2'));
for (const id of ['../../guest','some-user','', '4a6d1283-16c1-44a1-99ff-aabea20391d2?token=true']) check(() => assert.throws(() => salahStorageKey(id)));
const app=readFileSync('src/App.tsx','utf8');
const component=readFileSync('src/components/SalahTracker.tsx','utf8');
check(() => assert.match(app, /<SalahTracker key=\{authSession\?\.user\.id \?\? "guest"\}/));
check(() => assert.match(component, /window\.localStorage\.removeItem\(key\)/));
check(() => assert.match(component, /window\.confirm\(/));
check(() => assert.match(component, /event\.storageArea === window\.localStorage/));
check(() => assert.match(component, /last seven London calendar days/));
check(() => assert.doesNotMatch(component, /(?:fetch\(|XMLHttpRequest|navigator\.sendBeacon)/));
console.log(`PASS: ${passed}/${passed} private Salah tracker and account isolation checks`);
