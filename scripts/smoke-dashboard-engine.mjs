import assert from 'node:assert/strict';
import { evaluateWeather, getLondonClockParts, getNextJamaat, validateJamaatData } from '../src/features/dashboard/dashboard-engine.ts';
import fs from 'node:fs';

const now = Date.parse('2026-10-25T12:00:00Z');
const valid = {
  serviceDate: '2026-10-25', sourceLabel: 'Approved Zakaria Masjid timetable',
  verifiedAt: '2026-10-25T09:00:00Z', fetchedAt: '2026-10-25T11:45:00Z',
  fajr: '05:30', zuhr: '12:30', asr: '15:00', maghrib: '17:45', isha: '19:00', jumuah: '13:00',
};
let passed = 0;
function check(name, condition) { assert.ok(condition, name); passed++; console.log(`PASS ${name}`); }
check('missing timetable fails closed without invented defaults', validateJamaatData(null, now).state === 'unavailable');
check('partial timetable is rejected', validateJamaatData({ fajr: '06:00' }, now).state === 'unavailable');
check('invalid clock time is rejected', validateJamaatData({ ...valid, fajr: '25:90' }, now).state === 'unavailable');
check('stale fetched timetable is rejected', validateJamaatData({ ...valid, fetchedAt: '2026-10-20T00:00:00Z' }, now).state === 'unavailable');
check('backdated fetch timestamp cannot predate claimed verification', validateJamaatData({ ...valid, verifiedAt: '2026-10-25T11:55:00Z', fetchedAt: '2026-10-25T11:00:00Z' }, now).state === 'unavailable');
check('complete fresh source-labelled timetable is accepted', validateJamaatData(valid, now).state === 'ready');
check('UK timezone conversion handles the autumn clock change', getLondonClockParts(new Date('2026-10-25T01:30:00Z'))?.minutes === 90);
check('countdown refuses another service date', getNextJamaat(validateJamaatData({ ...valid, serviceDate: '2026-10-24' }, now), new Date(now)) === null);
const fridayNow = new Date('2026-10-30T12:45:00Z');
const friday = validateJamaatData({ ...valid, serviceDate: '2026-10-30', fetchedAt: '2026-10-30T12:30:00Z', verifiedAt: '2026-10-30T09:00:00Z' }, fridayNow.getTime());
check("Friday countdown can select Jumu'ah when it is next", getNextJamaat(friday, fridayNow)?.prayer === 'jumuah');
const sundayNow = new Date('2026-10-25T12:45:00Z');
check("non-Friday countdown never selects Jumu'ah", getNextJamaat(validateJamaatData({ ...valid, fetchedAt: '2026-10-25T12:30:00Z' }, sundayNow.getTime()), sundayNow)?.prayer !== 'jumuah');
check('weather warning acknowledges local conditions are unverified', evaluateWeather(1, 85)?.message.includes('local courtyard conditions have not been verified'));
check('invalid weather values fail closed', evaluateWeather('11', 20) === null);
const app = fs.readFileSync('src/App.tsx', 'utf8');
const component = fs.readFileSync('src/components/JamaatDashboard.tsx', 'utf8');
check('dashboard is mounted in app shell', app.includes('<JamaatDashboard />'));
check('dashboard contains no hard-coded mock prayer times', !/fajr:\s*["']\d{2}:\d{2}/i.test(component));
check('dashboard does not fabricate weather notices', component.includes('No weather warning is being issued'));
check('Jumu’ah card is included only on Friday in London', component.includes('...(isFridayInLondon ? ["jumuah" as const] : [])'));
check('initial timetable status exposes busy state to assistive technology', component.includes('aria-live="polite" aria-busy="true"'));
check('last-checked status does not show a misleading dash before first check', component.includes('isSyncing ? "Checking…" : "Not checked yet"'));
console.log(`Dashboard engine smoke test passed: ${passed}/${passed} assertions.`);
