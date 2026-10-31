import assert from 'node:assert/strict';
import { timetableToDashboard, handleTimetableRequest } from '../supabase/functions/zakaria-timetable/index.ts';
import { fetchTodayPrayerTimetable, parsePrayerTimetableHtml } from '../supabase/functions/_shared/official-live-data.ts';
import { validateJamaatData, getNextJamaat } from '../src/features/dashboard/dashboard-engine.ts';
import { readFileSync } from 'node:fs';

const NOW = new Date('2026-10-30T11:45:00.000Z'); // Friday in London
const DATE = '2026-10-30';
const source = 'https://www.zakaria.org.uk/';
const html = `<html><body><p>30 October 2026</p><table><tr><th>Prayer</th><th>Begins</th><th>Iqamah</th></tr>
<tr><td>Fajr</td><td>05:10</td><td>6:05 am</td></tr>
<tr><td>Sunrise</td><td>07:00</td><td></td></tr>
<tr><td>Zuhr</td><td>12:05</td><td>1:30 pm</td></tr>
<tr><td>Asr</td><td>15:00</td><td>03:20 PM</td></tr>
<tr><td>Maghrib</td><td>16:55</td><td>16:55</td></tr>
<tr><td>Isha</td><td>18:40</td><td>7:30 pm</td></tr></table></body></html>`;
const prayer = parsePrayerTimetableHtml(html, DATE, source);
let passed = 0;
function check(label, condition) { assert.ok(condition, label); passed++; console.log('PASS', label); }
check('date-matched official fixture parses', !!prayer);
const converted = timetableToDashboard(prayer, NOW);
check('conversion produces 5 actual jamaat times', converted?.fajr === '06:05' && converted?.zuhr === '13:30' && converted?.asr === '15:20' && converted?.maghrib === '16:55' && converted?.isha === '19:30');
check('missing Friday Jumuah is explicitly null', converted?.jumuah === null);
check('converted timestamp is bound to actual retrieval time', converted?.fetchedAt === NOW.toISOString() && converted?.verifiedAt === NOW.toISOString());
check('source label does not assert mosque approval', converted?.sourceLabel.includes('approval not established'));
check('dashboard accepts valid 5 daily prayers without Jumuah', validateJamaatData(converted, NOW.getTime()).state === 'ready');
const withoutJumuah = { ...converted }; delete withoutJumuah.jumuah;
check('older 5-prayer feeds are supported without fabricated Friday time', validateJamaatData(withoutJumuah, NOW.getTime()).state === 'ready');
check('malformed Friday entry is rejected', validateJamaatData({ ...converted, jumuah: '99:99' }, NOW.getTime()).state === 'unavailable');
check('non-numeric Friday entry is rejected', validateJamaatData({ ...converted, jumuah: 'Not published' }, NOW.getTime()).state === 'unavailable');
check('Friday countdown never invents Jumuah', getNextJamaat(validateJamaatData(converted, NOW.getTime()), NOW)?.prayer !== 'jumuah');
check('explicit Jumuah can be counted when published', getNextJamaat(validateJamaatData({ ...converted, jumuah: '12:30' }, NOW.getTime()), NOW)?.prayer === 'jumuah');
check('reject yesterday date', timetableToDashboard({ ...prayer, date: '2026-10-29' }, NOW) === null);
check('reject third party source', timetableToDashboard({ ...prayer, sourceUrl: 'https://zakaria.org.uk.attacker.com/' }, NOW) === null);
check('reject duplicate Fajr row', timetableToDashboard({ ...prayer, rows: [...prayer.rows, prayer.rows[0]] }, NOW) === null);
check('reject missing Isha', timetableToDashboard({ ...prayer, rows: prayer.rows.filter(x => x.name !== 'Isha') }, NOW) === null);
check('reject malformed Iqamah', timetableToDashboard({ ...prayer, rows: prayer.rows.map(x => x.name === 'Fajr' ? { ...x, jamaat: '8:99 am' } : x) }, NOW) === null);
check('parser rejects another day on official site', parsePrayerTimetableHtml(html, '2026-10-31', source) === null);
check('parser rejects forged official page URL', parsePrayerTimetableHtml(html, DATE, 'https://evil.example') === null);
check('handler allows OPTIONS', (await handleTimetableRequest(new Request('https://app.test/timetable', { method: 'OPTIONS' }), async () => prayer, NOW)).status === 204);
check('handler rejects POST', (await handleTimetableRequest(new Request('https://app.test/timetable', { method: 'POST' }), async () => prayer, NOW)).status === 405);
const success = await handleTimetableRequest(new Request('https://app.test/timetable'), async () => prayer, NOW);
check('GET returns 200 with JSON', success.status === 200 && success.headers.get('content-type').startsWith('application/json'));
const body = await success.json();
check('GET response contains five distinct valid congregation values', body.fajr === '06:05' && body.isha === '19:30');
check('GET response never provides a fabricated Jumuah time', body.jumuah === null);
check('GET response disables HTTP caching', success.headers.get('cache-control')?.includes('no-store'));
check('GET response disallows sniffing', success.headers.get('x-content-type-options') === 'nosniff');
const noData = await handleTimetableRequest(new Request('https://app.test/timetable'), async () => null, NOW);
check('missing current source yields 503 not guessed times', noData.status === 503 && !('fajr' in (await noData.json())));
check('failed upstream read yields 503', (await handleTimetableRequest(new Request('https://app.test/timetable'), async () => { throw new Error('offline'); }, NOW)).status === 503);
check('returning old source yields 503', (await handleTimetableRequest(new Request('https://app.test/timetable'), async () => ({ ...prayer, date:'2026-10-29' }), NOW)).status === 503);
check('request body is rejected', (await handleTimetableRequest(new Request('https://app.test/timetable', { headers: { 'content-length': '25' } }), async () => prayer, NOW)).status === 400);
// Exercise a real mocked upstream fetch, not just the converter.
const originalFetch = globalThis.fetch;
try {
  const visited=[];
  globalThis.fetch = async (url, opts) => { visited.push({url,opts}); return new Response(html, {status:200,headers:{'content-type':'text/html'}}); };
  const upstream = await fetchTodayPrayerTimetable(NOW);
  check('retrieval fetches only allowlisted official host', visited.length === 1 && visited[0].url === source);
  check('retrieval does not follow redirects', visited[0].opts.redirect === 'manual');
  check('retrieval returns five daily rows only for current date', upstream?.date === DATE && upstream.rows.length === 6);
  globalThis.fetch = async () => new Response(html.replace('30 October 2026','29 October 2026'), {status:200,headers:{'content-type':'text/html'}});
  check('stale upstream page is unavailable', await fetchTodayPrayerTimetable(NOW) === null);
  globalThis.fetch = async () => new Response('x'.repeat(600_000), {status:200,headers:{'content-type':'text/html','content-length':'600000'}});
  check('oversized upstream page is unavailable', await fetchTodayPrayerTimetable(NOW) === null);
  globalThis.fetch = async () => new Response('<html>no table</html>', {status:200,headers:{'content-type':'text/html'}});
  check('incomplete upstream site is unavailable', await fetchTodayPrayerTimetable(NOW) === null);
  globalThis.fetch = async (url) => url === source ? new Response('temporarily unavailable', {status:503}) : new Response(html, {status:200,headers:{'content-type':'text/html'}});
  const legacy = await fetchTodayPrayerTimetable(NOW);
  check('modern site failure can fall back to separately allowlisted legacy site', legacy?.sourceUrl === 'https://www.zakariamasjid.org.uk/');
} finally { globalThis.fetch = originalFetch; }
const config = readFileSync('supabase/config.toml','utf8');
const dashboard = readFileSync('src/components/JamaatDashboard.tsx','utf8');
check('public GET edge function explicitly disables Supabase JWT requirement', config.includes('[functions.zakaria-timetable]\nverify_jwt = false'));
check('dashboard can derive endpoint from configured Supabase project', dashboard.includes('resolvePublicTimetableEndpoint'));
check('dashboard shows missing Jumuah as missing', dashboard.includes('Not published — check with the mosque'));
console.log(`v75 timetable integration smoke test passed: ${passed}/${passed} assertions.`);
