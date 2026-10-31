/** Dependency-free parser smoke test. This validates parser behavior on fixtures,
 * not live-site compatibility; use npm run check:zakaria-live for that. */
import assert from 'node:assert/strict';
import {
  parseOfficialEventsHtml,
  parsePrayerTimetableHtml,
  formatPrayerContext,
} from '../supabase/functions/_shared/official-live-data.ts';

const date = '2026-10-22';
const officialShapeFixture = `<!doctype html><html><body>
  <p>22 October 2026 10 Jumādā al-Ula 1448 Zuhr Jamaat</p>
  <table><tr><th>Prayer</th><th>Begins</th><th>Jamaat</th></tr>
    <tr><td>Fajr</td><td>5:49 am</td><td>7:00 am</td></tr>
    <tr><td>Sunrise</td><td>7:47 am</td><td></td></tr>
    <tr><td>Zuhr</td><td>12:55 pm</td><td>1:30 pm</td></tr>
    <tr><td>Asr</td><td>4:01 pm</td><td>5:00 pm</td></tr>
    <tr><td>Maghrib</td><td>5:59 pm</td><td>5:59 pm</td></tr>
    <tr><td>Isha</td><td>7:31 pm</td><td>8:00 pm</td></tr>
  </table></body></html>`;

const parsed = parsePrayerTimetableHtml(officialShapeFixture, date);
assert.ok(parsed, 'parses complete current-date prayer table');
assert.equal(parsed.rows.find((row) => row.name === 'Fajr')?.begins, '5:49 am');
assert.equal(parsed.rows.find((row) => row.name === 'Fajr')?.jamaat, '7:00 am');
assert.equal(parsed.rows.find((row) => row.name === 'Zuhr')?.begins, '12:55 pm');
assert.equal(parsed.rows.find((row) => row.name === 'Zuhr')?.jamaat, '1:30 pm');
assert.equal(parsePrayerTimetableHtml(officialShapeFixture, '2026-10-23'), null, 'rejects stale timetable');
assert.equal(parsePrayerTimetableHtml(officialShapeFixture.replace('<td>Asr</td>', '<td>Missing</td>'), date), null, 'rejects incomplete timetable');
assert.equal(parsePrayerTimetableHtml(officialShapeFixture.replace('<td>5:49 am</td>', '<td>tomorrow</td>'), date), null, 'rejects malformed time');
// The newer same-address Zakaria site labels the congregation column Iqamah.
const modernFixture = officialShapeFixture.replace('Jamaat</th>', 'Iqamah</th>');
const modernSource = 'https://www.zakaria.org.uk/';
const modernParsed = parsePrayerTimetableHtml(modernFixture, date, modernSource);
assert.ok(modernParsed, 'accepts the newer official page Iqamah column');
assert.equal(modernParsed.sourceUrl, modernSource, 'preserves the actual official source URL');
assert.equal(parsePrayerTimetableHtml(modernFixture, date, 'https://lookalike.example/'), null, 'rejects third-party timetable source metadata');
assert.equal(parsePrayerTimetableHtml(modernFixture, '2026-10-23', modernSource), null, 'rejects stale newer official timetable');

const context = formatPrayerContext(parsed, new Date('2026-10-22T12:00:00Z'));
assert.match(context, /LIVE OFFICIAL ZAKARIA PRAYER TIMETABLE/);
assert.match(context, /Fajr: begins 5:49 am; jamaat 7:00 am/);

const now = new Date('2026-10-22T12:00:00Z');
assert.deepEqual(parseOfficialEventsHtml('<h1>Our Events</h1>[trx_sc_events type=”default” past=”” cat=”0” orderby=”post_date” title=”upcoming events” count=”8” columns=”1”]', now), [], 'does not invent events from the official page shortcode placeholder');
const jsonLdEvent = `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'Event', name: 'Community Open Day',
  startDate: '2026-11-02', url: 'https://www.zakariamasjid.org.uk/our-events/community-open-day',
})}</script>`;
assert.equal(parseOfficialEventsHtml(jsonLdEvent, now)[0]?.title, 'Community Open Day', 'accepts dated event tied to official host');
const thirdPartyEvent = `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'Event', name: 'Unverified Event',
  startDate: '2026-11-02', url: 'https://example.com/event',
})}</script>`;
assert.deepEqual(parseOfficialEventsHtml(thirdPartyEvent, now), [], 'rejects unrelated event URL without Zakaria organiser');
assert.deepEqual(parseOfficialEventsHtml(jsonLdEvent.replace('2026-11-02', '2026-10-01'), now), [], 'rejects past event');
console.log('PASS: 18 dependency-free live-source parser assertions.');
console.log('Scope: fixture-only parser validation; does NOT prove live-site HTML compatibility or network access.');
