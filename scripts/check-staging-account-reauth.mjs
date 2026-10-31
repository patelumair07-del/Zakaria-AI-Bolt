/**
 * v111 OPT-IN, read-only Supabase account deletion step-up verification.
 * Verifies two tokens for the SAME disposable staging Auth user via /auth/v1/user.
 * One token must be freshly issued after interactive password sign-in, the other
 * must be REFRESHED FROM AN OLDER sign-in (not a second interactive sign-in).
 * Never sends any deletion request, service-role key, password, or model prompt.
 * Do not place session JWTs in workflow inputs, files, command-line args or logs.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateStagingProviderConfig } from './check-live-staging-provider.mjs';
import { hasRecentInteractiveLogin, readJwtClaims } from '../supabase/functions/_shared/account-delete-guard.ts';

const SAFE_ERROR = 'FAIL: staging Auth step-up evidence was not verified. Check disposable staging tokens and AMR timestamp semantics; no deletion was attempted.';
const isJwt = token => typeof token === 'string' && token.length >= 20 && token.length <= 8192 && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token);
const isUuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

async function verifySupabaseSession(project, token, fetcher) {
  const response = await fetcher(`${project.origin}/auth/v1/user`, {
    method: 'GET', redirect: 'error', cache: 'no-store', credentials: 'omit',
    headers: { apikey: project.key, Authorization: `Bearer ${token}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status !== 200 || !/application\/json/i.test(response.headers.get('content-type') || '')) throw new Error(SAFE_ERROR);
  // User detail is only checked in memory. Never log it or write it to disk.
  if (Number(response.headers.get('content-length')) > 16_384) throw new Error(SAFE_ERROR);
  const raw = await response.text();
  if (raw.length > 16_384) throw new Error(SAFE_ERROR);
  let user;
  try { user = JSON.parse(raw); } catch { throw new Error(SAFE_ERROR); }
  if (!user || !isUuid(user.id)) throw new Error(SAFE_ERROR);
  return user.id;
}

export async function checkStagingAccountReauth(rawUrl, rawKey, freshJwt, refreshedJwt, fetcher = fetch, nowSeconds = Math.floor(Date.now() / 1000)) {
  const project = validateStagingProviderConfig(rawUrl, rawKey);
  if (!project || !isJwt(freshJwt) || !isJwt(refreshedJwt) || freshJwt === refreshedJwt ||
    !Number.isSafeInteger(nowSeconds)) throw new Error(SAFE_ERROR);
  const fresh = readJwtClaims(freshJwt);
  const refreshed = readJwtClaims(refreshedJwt);
  // Before any request: both tokens are evidently from a single staged Auth user,
  // not anon, service_role, a different project or an arbitrary JWT issuer.
  if (!fresh || !refreshed || !isUuid(fresh.sub) || fresh.sub !== refreshed.sub ||
      fresh.role !== 'authenticated' || refreshed.role !== 'authenticated' ||
      fresh.iss !== `${project.origin}/auth/v1` || refreshed.iss !== `${project.origin}/auth/v1` ||
      !hasRecentInteractiveLogin(freshJwt, nowSeconds) || hasRecentInteractiveLogin(refreshedJwt, nowSeconds)) {
    throw new Error(SAFE_ERROR);
  }
  try {
    const [freshId, refreshedId] = await Promise.all([
      verifySupabaseSession(project, freshJwt, fetcher),
      verifySupabaseSession(project, refreshedJwt, fetcher),
    ]);
    if (freshId !== fresh.sub || refreshedId !== fresh.sub) throw new Error(SAFE_ERROR);
  } catch {
    throw new Error(SAFE_ERROR);
  }
  return true;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  checkStagingAccountReauth(
    process.env.ZAKARIA_STAGING_SUPABASE_URL,
    process.env.ZAKARIA_STAGING_PUBLIC_KEY,
    process.env.ZAKARIA_STAGING_FRESH_AUTH_JWT,
    process.env.ZAKARIA_STAGING_REFRESHED_AUTH_JWT,
  ).then(() => {
    console.log('PASS: one fresh interactive staging login and an older refreshed staging session passed read-only remote Auth checks.');
    console.log('LIMITS: no account was deleted; this does not establish live deletion, database cascade, replay resistance or retention.');
  }).catch(() => { console.error(SAFE_ERROR); process.exitCode = 2; });
}
