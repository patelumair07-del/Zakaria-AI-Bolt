import assert from 'node:assert/strict';
import { synchronizeTimetable } from '../src/features/dashboard/timetable-sync.ts';

const now = new Date('2026-10-25T12:00:00.000Z');
const valid = {
  serviceDate: '2026-10-25', sourceLabel: 'Test label not used as authority', sourceUrl: 'https://www.zakaria.org.uk/', evidenceKind: 'parsed-public-website-table', mosqueApproval: 'not-confirmed',
  verifiedAt: '2026-10-25T11:50:00.000Z', fetchedAt: '2026-10-25T11:55:00.000Z',
  fajr: '05:30', zuhr: '12:30', asr: '15:00', maghrib: '17:45', isha: '19:00', jumuah: null,
};
let passed = 0;
function check(name, condition) { assert.ok(condition, name); passed++; console.log(`PASS ${name}`); }

const originalFetch = globalThis.fetch;
const originalWindow = globalThis.window;
const memoryStorage = new Map();
const mockWindow = { localStorage: {
  getItem(key) { return memoryStorage.has(key) ? memoryStorage.get(key) : null; },
  setItem(key, value) { memoryStorage.set(key, String(value)); },
  removeItem(key) { memoryStorage.delete(key); },
} };
try {
  globalThis.window = mockWindow;
  globalThis.fetch = async () => new Response(JSON.stringify(valid), { status: 200, headers: { 'content-type': 'application/json' } });
  const live = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('complete recent configured feed payload is accepted as live', live.syncSource === 'live_api' && live.status.state === 'ready');
  check('accepted live timetable is cached for offline use', memoryStorage.has('zakaria_timetable_snapshot_v3'));

  globalThis.fetch = async () => { throw new Error('offline after successful sync'); };
  const cached = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('network loss falls back only to the same-day feed-bound snapshot', cached.syncSource === 'local_cache' && cached.status.state === 'ready' && cached.status.times.serviceDate === '2026-10-25');

  memoryStorage.set('zakaria_timetable_snapshot_v3', JSON.stringify({ version:3, endpoint:'https://example.invalid/timetable', savedAt:now.toISOString(), times: { ...valid, serviceDate: '2026-10-24' } }));
  const oldCache = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('previous-day cached timetable is rejected', oldCache.status.state === 'unavailable' && oldCache.syncSource === 'unavailable');
  memoryStorage.set('zakaria_timetable_snapshot_v3', JSON.stringify({ version:3, endpoint:'https://example.invalid/timetable', savedAt:now.toISOString(), times: { ...valid, fajr: 'not-a-time' } }));
  const corruptCache = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('corrupted cached timetable is rejected', corruptCache.status.state === 'unavailable');
  memoryStorage.clear();

  // An old v1 cache contains no endpoint binding. It is not trusted.
  memoryStorage.set('zakaria_verified_timetable_v1', JSON.stringify(valid));
  const legacy = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('legacy unbound cache is not trusted', legacy.status.state === 'unavailable');
  memoryStorage.clear();
  memoryStorage.set('zakaria_timetable_snapshot_v3', JSON.stringify({ version:3, endpoint:'https://example.invalid/timetable', savedAt:now.toISOString(), times:valid }));
  const otherEndpoint = await synchronizeTimetable('https://other.invalid/timetable', now);
  check('snapshot is not reused across different endpoints', otherEndpoint.status.state === 'unavailable');
  const missingEndpoint = await synchronizeTimetable('', now);
  check('snapshot is not trusted when endpoint configuration disappears', missingEndpoint.status.state === 'unavailable');
  memoryStorage.clear();
  memoryStorage.set('zakaria_timetable_snapshot_v3', JSON.stringify({ version:3, endpoint:'https://example.invalid/timetable', savedAt:'2020-01-01T00:00:00Z', times:valid }));
  const staleSnapshot = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('outdated snapshot timestamp is rejected', staleSnapshot.status.state === 'unavailable');
  memoryStorage.clear();
  memoryStorage.set('zakaria_timetable_snapshot_v3', JSON.stringify({ version:3, endpoint:'https://example.invalid/timetable', savedAt:'2030-01-01T00:00:00Z', times:valid }));
  const futureSnapshot = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('snapshot dated far in the future is rejected', futureSnapshot.status.state === 'unavailable');
  memoryStorage.clear();

  globalThis.fetch = async () => new Response(JSON.stringify({ ...valid, fajr: '99:99' }), { status: 200, headers: { 'content-type': 'application/json' } });
  const corrupt = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('corrupt network time is never displayed', corrupt.status.state === 'unavailable');

  globalThis.fetch = async () => new Response(JSON.stringify({ version:3, endpoint:'https://example.invalid/timetable', savedAt:now.toISOString(), times: { ...valid, serviceDate: '2026-10-24' } }), { status: 200, headers: { 'content-type': 'application/json' } });
  const wrongDate = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('prior-day service date is rejected', wrongDate.status.state === 'unavailable');

  globalThis.fetch = async () => new Response('{}', { status: 503 });
  const serverError = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('server errors fail closed without fabricated times', serverError.status.state === 'unavailable');

  globalThis.fetch = async () => { throw new Error('offline'); };
  const offline = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('network failure without verified cache stays unavailable', offline.status.state === 'unavailable');

  const unconfigured = await synchronizeTimetable('', now);
  check('missing endpoint does not use hard-coded prayer times', unconfigured.status.state === 'unavailable' && unconfigured.syncSource === 'unavailable');

  const unsafe = await synchronizeTimetable('http://example.invalid/timetable', now);
  check('non-HTTPS endpoint is not requested', unsafe.status.state === 'unavailable');

  globalThis.fetch = async () => new Response('x'.repeat(17_000), { status: 200 });
  const oversized = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('oversized timetable JSON is rejected without display', oversized.status.state === 'unavailable');

  globalThis.fetch = async () => new Response('not-json', { status: 200 });
  const badJson = await synchronizeTimetable('https://example.invalid/timetable', now);
  check('malformed timetable JSON is rejected without display', badJson.status.state === 'unavailable');

  const userInfo = await synchronizeTimetable('https://user:password@example.invalid/timetable', now);
  check('configured endpoint with embedded credentials is rejected', userInfo.status.state === 'unavailable');

  const wrongProtocol = await synchronizeTimetable('javascript:alert(1)', now);
  check('non-HTTP configured endpoint is rejected', wrongProtocol.status.state === 'unavailable');

  const source = await import('node:fs');
  const component = source.readFileSync('src/components/JamaatDashboard.tsx', 'utf8');
  check('dashboard exposes sync source and manual retry', component.includes('Sync source:') && component.includes('Try again'));
  check('dashboard masks stored times when the London service date changes', component.includes('expiredOnScreen') && component.includes('syncedStatus.times.serviceDate !== ukClock?.date') && component.includes('status.state !== "ready"'));
  check('dashboard provides a refresh action even when timetable is ready', component.includes('Refresh timetable'));
  check('dashboard shows the service date and original fetch time', component.includes('status.times.serviceDate') && component.includes('status.times.fetchedAt'));
  check('dashboard does not imply an independently confirmed source', component.includes('does not independently establish mosque endorsement or accuracy'));
} finally {
  globalThis.fetch = originalFetch;
  if (originalWindow === undefined) delete globalThis.window;
  else globalThis.window = originalWindow;
}
console.log(`Timetable sync smoke test passed: ${passed}/${passed} assertions.`);
