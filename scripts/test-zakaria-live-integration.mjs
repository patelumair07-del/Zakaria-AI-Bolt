/**
 * Dependency-free integration tests for the official-source fetch boundary.
 * These mock HTTP responses to exercise fetch, validation and safe fallbacks.
 * They do NOT prove the live site currently serves this HTML; run
 * `npm run check:zakaria-live` from a network-enabled environment for that.
 */
import assert from 'node:assert/strict';
import { fetchLiveZakariaContext } from '../supabase/functions/_shared/official-live-data.ts';

const now = new Date('2026-10-22T12:00:00.000Z');
const prayerPage = `<!doctype html><html><body>
  <h1>22 October 2026</h1>
  <table><tr><th>Prayer</th><th>Begins</th><th>Jamaat</th></tr>
    <tr><td>Fajr</td><td>5:49 am</td><td>7:00 am</td></tr>
    <tr><td>Sunrise</td><td>7:47 am</td><td></td></tr>
    <tr><td>Zuhr</td><td>12:55 pm</td><td>1:30 pm</td></tr>
    <tr><td>Asr</td><td>4:01 pm</td><td>5:00 pm</td></tr>
    <tr><td>Maghrib</td><td>5:59 pm</td><td>5:59 pm</td></tr>
    <tr><td>Isha</td><td>7:31 pm</td><td>8:00 pm</td></tr>
  </table></body></html>`;
const htmlResponse = (html) => new Response(html, {
  status: 200,
  headers: { 'Content-Type': 'text/html; charset=utf-8' },
});
let checks = 0;
async function check(name, run) {
  await run();
  checks += 1;
  console.log(`PASS ${checks}: ${name}`);
}

const originalFetch = globalThis.fetch;
try {
  await check('valid, date-matched prayer page returns verified context with begins/jamaat distinct', async () => {
    globalThis.fetch = async () => htmlResponse(prayerPage);
    const result = await fetchLiveZakariaContext('What are prayer times today?', now);
    assert.match(result, /LIVE OFFICIAL ZAKARIA PRAYER TIMETABLE/);
    assert.match(result, /Fajr: begins 5:49 am; jamaat 7:00 am/);
    assert.match(result, /Zuhr: begins 12:55 pm; jamaat 1:30 pm/);
  });

  await check('stale prayer page fails closed without presenting times as verified', async () => {
    globalThis.fetch = async () => htmlResponse(prayerPage.replace('22 October 2026', '21 October 2026'));
    const result = await fetchLiveZakariaContext('What are prayer times today?', now);
    assert.match(result, /Current prayer times are not verified/);
    assert.doesNotMatch(result, /Fajr: begins 5:49 am/);
  });

  await check('off-domain redirect is not followed', async () => {
    const requested = [];
    globalThis.fetch = async (url) => {
      requested.push(String(url));
      return new Response(null, { status: 302, headers: { Location: 'https://example.com/steal' } });
    };
    const result = await fetchLiveZakariaContext('What are prayer times today?', now);
    assert.deepEqual(requested, ['https://www.zakaria.org.uk/', 'https://www.zakariamasjid.org.uk/']);
    assert.match(result, /Current prayer times are not verified/);
  });

  await check('official-site redirect to a nonstandard port is refused before requesting it', async () => {
    const requested=[];
    globalThis.fetch=async url => {
      requested.push(String(url));
      return new Response(null,{status:302,headers:{Location:'https://zakaria.org.uk:8443/'}});
    };
    const result=await fetchLiveZakariaContext('What are prayer times today?',now);
    assert.deepEqual(requested,['https://www.zakaria.org.uk/','https://www.zakariamasjid.org.uk/']);
    assert.match(result,/Current prayer times are not verified/);
  });

  await check('network failure returns an honest official-source fallback', async () => {
    globalThis.fetch = async () => { throw new Error('network unavailable'); };
    const result = await fetchLiveZakariaContext('What are prayer times today?', now);
    assert.match(result, /could not retrieve an official Zakaria Masjid homepage/);
    assert.match(result, /do not guess/i);
  });

  await check('official events shortcode does not become an invented event list', async () => {
    globalThis.fetch = async () => htmlResponse('<h1>Our Events</h1><p>[trx_sc_events title="upcoming events" count="8"]</p>');
    const result = await fetchLiveZakariaContext('What events are coming up?', now);
    assert.match(result, /rendered as a placeholder/);
    assert.match(result, /This does not mean there are no events/);
    assert.doesNotMatch(result, /Event: /);
  });

  await check('structured upcoming event title/date are passed with detail limits', async () => {
    globalThis.fetch = async () => htmlResponse('<article class="event-item"><h3>Community Evening</h3><time datetime="2026-10-25">25 October 2026</time></article>');
    const result = await fetchLiveZakariaContext('What events are coming up?', now);
    assert.match(result, /LIVE OFFICIAL ZAKARIA MASJID EVENTS/);
    assert.match(result, /Event: Community Evening; date: 2026-10-25/);
    assert.match(result, /Do not infer venue, speaker, time, booking, cancellation status/);
  });

  await check('date-matched newer official page accepts Iqamah as the congregation-time label', async () => {
    const requested = [];
    globalThis.fetch = async (url) => {
      requested.push(String(url));
      return htmlResponse(prayerPage.replace('Jamaat</th>', 'Iqamah</th>'));
    };
    const result = await fetchLiveZakariaContext('What are prayer times today?', now);
    assert.match(result, /LIVE OFFICIAL ZAKARIA PRAYER TIMETABLE/);
    assert.match(result, /Source: https:\/\/www.zakaria.org.uk\//);
    assert.deepEqual(requested, ['https://www.zakaria.org.uk/']);
  });

  await check('newer site fails date check then legacy site can supply a validated table', async () => {
    const requested = [];
    globalThis.fetch = async (url) => {
      requested.push(String(url));
      return htmlResponse(String(url).includes('zakaria.org.uk')
        ? prayerPage.replace('22 October 2026', '21 October 2026')
        : prayerPage);
    };
    const result = await fetchLiveZakariaContext('What are prayer times today?', now);
    assert.match(result, /LIVE OFFICIAL ZAKARIA PRAYER TIMETABLE/);
    assert.match(result, /Source: https:\/\/www.zakariamasjid.org.uk\//);
    assert.equal(requested.length, 2);
  });

  await check('both outdated official homepages fail closed without guessed times', async () => {
    globalThis.fetch = async () => htmlResponse(prayerPage.replace('22 October 2026', '21 October 2026'));
    const result = await fetchLiveZakariaContext('What are prayer times today?', now);
    assert.match(result, /Current prayer times are not verified/);
    assert.doesNotMatch(result, /Fajr: begins 5:49 am/);
  });

  await check('a safe redirect from www to apex new site remains on allowlist', async () => {
    const requests = [];
    globalThis.fetch = async (url) => {
      requests.push(String(url));
      if (requests.length === 1) return new Response(null, { status: 301, headers: { Location: 'https://zakaria.org.uk/' } });
      return htmlResponse(prayerPage.replace('Jamaat</th>', 'Iqamah</th>'));
    };
    const result = await fetchLiveZakariaContext('What are prayer times today?', now);
    assert.match(result, /LIVE OFFICIAL ZAKARIA PRAYER TIMETABLE/);
    assert.deepEqual(requests, ['https://www.zakaria.org.uk/', 'https://zakaria.org.uk/']);
  });

  await check('a malformed Iqamah row never becomes a verified prayer time', async () => {
    globalThis.fetch = async () => htmlResponse(prayerPage.replace('Jamaat</th>', 'Iqamah</th>').replace('<td>5:49 am</td>', '<td>unsafe value</td>'));
    const result = await fetchLiveZakariaContext('What are prayer times today?', now);
    assert.match(result, /Current prayer times are not verified/);
  });

  await check('non-today prayer request does not fetch or reuse today data', async () => {
    let calls = 0;
    globalThis.fetch = async () => { calls += 1; return htmlResponse(prayerPage); };
    const result = await fetchLiveZakariaContext('What are prayer times tomorrow?', now);
    assert.equal(calls, 0);
    assert.match(result, /date other than today/);
    assert.doesNotMatch(result, /Fajr: begins 5:49 am/);
  });

  await check('unrelated question avoids unnecessary official-site fetch', async () => {
    let calls = 0;
    globalThis.fetch = async () => { calls += 1; return htmlResponse(prayerPage); };
    const result = await fetchLiveZakariaContext('What is the meaning of community?', now);
    assert.equal(calls, 0);
    assert.equal(result, '');
  });
} finally {
  globalThis.fetch = originalFetch;
}

console.log(`PASS: ${checks} dependency-free official-source integration assertions.`);
console.log('Scope: mocked HTTP integration only; this is not a live-site check or a deployed-service test.');
