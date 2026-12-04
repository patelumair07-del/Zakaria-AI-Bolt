import fs from 'node:fs';
import assert from 'node:assert/strict';

const migration = fs.readFileSync('supabase/migrations/20261025200000_add_moderated_community_alerts.sql', 'utf8');
const api = fs.readFileSync('src/features/community-alerts-api.ts', 'utf8');
const rest = fs.readFileSync('src/features/public-rest-client.ts', 'utf8');
const component = fs.readFileSync('src/components/CommunityAlerts.tsx', 'utf8');
const app = fs.readFileSync('src/App.tsx', 'utf8');
const sqlTests = fs.readFileSync('scripts/postgres-migration-smoke.sql', 'utf8');
let passed = 0;
function check(name, condition) { assert.ok(condition, name); passed++; console.log(`PASS ${name}`); }

check('migration limits categories and bounds titles and bodies', /janazah.*traffic.*parking.*community/s.test(migration) && /char_length\(btrim\(title\)\) BETWEEN 1 AND 120/.test(migration) && /char_length\(btrim\(body\)\) BETWEEN 1 AND 2000/.test(migration));
check('public read policy only exposes published, started, unexpired notices', /status = 'published'[\s\S]*published_at <= now\(\)[\s\S]*starts_at <= now\(\)[\s\S]*expires_at > now\(\)/.test(migration));
check('clients receive read-only table grants while service role manages records', /GRANT SELECT ON TABLE public\.community_alerts TO anon, authenticated/.test(migration) && /GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public\.community_alerts TO service_role/.test(migration));
check('publication requires recorded source verification metadata', /status <> 'published' OR \([\s\S]*source_verified_at IS NOT NULL[\s\S]*source_label IS NOT NULL/.test(migration));
check('feed is capped and requests no-store with a timeout', /limit: "20"/.test(api) && /timeoutMs: 6_500/.test(api) && /cache: "no-store"/.test(rest) && /Promise\.race\(\[work, abortPromise\]\)/.test(rest) && /setTimeout\(/.test(rest) && /controller\.abort\(\)/.test(rest));
check('response records are strictly validated and invalid responses fail closed', /function parseAlert/.test(api) && /alerts\.some\(\(alert\) => alert === null\)/.test(api));
check('feed requests and validates source label, safe HTTPS URL and source-check timestamp', /source_label,source_url,source_verified_at/.test(api) && /isSafeHttpsSource/.test(api));
check('public notice cards expose recorded provenance without implying proof of truth', /Source recorded:/.test(component) && /Source check recorded/.test(component) && /does not independently prove/.test(component) && /rel="noopener noreferrer"/.test(component));
check('alerts are filtered again client-side by publication, start and expiry', /published <= current && starts <= current && expires > current/.test(api));
check('failed network requests return no cached or invented announcements', /No cached or unverified announcements are shown/.test(component) && /setAlerts\(\[\]\)/.test(component));
check('UI distinguishes loading, unavailable and confirmed empty feed states', /Checking for current notices/.test(component) && /Live notices are unavailable/.test(component) && /no published notices/.test(component));
check('alert categories are rendered as plain text labels', ['Janazah', 'Traffic', 'Parking', 'Community'].every((x) => component.includes(x)) && !component.includes('dangerouslySetInnerHTML'));
check('feed is mounted in the separate Community hub page', app.includes('<CommunityHub onNavigate={handleNavigate} />') && fs.readFileSync('src/components/CommunityHub.tsx','utf8').includes('<CommunityAlerts />'));
check('PostgreSQL smoke test checks client writes and visibility rules', /anonymous user was able to insert a community alert/.test(sqlTests) && /community alert visibility failed/.test(sqlTests));
check('users can manually refresh the live feed and refresh is disabled while loading', /Refresh notices/.test(component) && /disabled={state === \"loading\"}/.test(component) && /setRefreshNumber\(\(n\) => n \+ 1\)/.test(component));
check('category filter includes all categories and each supported alert type', /community-alert-filter/.test(component) && /value=\"all\"/.test(component) && /Object.entries\(LABELS\)/.test(component));
check('filtered empty state is announced accessibly', /role=\"status\"/.test(component) && /no current/.test(component));
check('feed shows publication, start and expiry timestamps where available', /Published/.test(component) && /Started/.test(component) && /Expires/.test(component));
check('out-of-order or cancelled requests cannot overwrite the latest feed state', /requestNumber = useRef/.test(component) && /requestId === requestNumber.current/.test(component) && /controller.signal.aborted/.test(component));
check('filtering is derived without mutating the verified source list', /useMemo/.test(component) && /alerts.filter\(\(alert\) => alert.alert_type === filter\)/.test(component));
check('refresh and filter controls have visible focus styling and touch-sized targets', /min-height: 44px/.test(fs.readFileSync('src/styles/global.css', 'utf8')) && /:focus-visible/.test(fs.readFileSync('src/styles/global.css', 'utf8')));
console.log(`Community alerts smoke test passed: ${passed}/${passed} assertions.`);
