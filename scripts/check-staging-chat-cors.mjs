/**
 * Real, zero-provider-spend staging CORS canary. Sends only OPTIONS preflights.
 * The Edge Function must reflect the known private staging origin exactly and
 * deny an arbitrary website origin without any CORS allow header.
 * A gateway that rewrites OPTIONS into permissive wildcard responses fails.
 */
import { validateStagingProviderConfig } from './check-live-staging-provider.mjs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function validateWebOrigin(raw) {
  if (typeof raw !== 'string' || raw.length > 250 || raw !== raw.trim()) return null;
  let url;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
      url.pathname !== '/' || url.origin !== raw.replace(/\/$/, '')) return null;
  return url.origin;
}

export async function runStagingCorsCanary(webUrl, supabaseUrl, publicKey, fetcher=fetch) {
  const origin = validateWebOrigin(webUrl);
  const project = validateStagingProviderConfig(supabaseUrl, publicKey);
  if (!origin || !project) throw new Error('BLOCKED: valid HTTPS staging website and public Supabase configuration required.');
  const endpoint = project.origin+'/functions/v1/zakaria-ai-chat';
  const preflight = async (requestOrigin) => fetcher(endpoint, {
    method: 'OPTIONS', credentials: 'omit', redirect: 'error', cache: 'no-store',
    headers: {
      Origin: requestOrigin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,authorization,apikey',
      apikey: publicKey,
    },
    signal: AbortSignal.timeout(10_000),
  });
  const allowed = await preflight(origin);
  if (!allowed.ok || allowed.headers.get('access-control-allow-origin') !== origin ||
      !/\bOrigin\b/i.test(allowed.headers.get('vary') || '') ||
      !/\bPOST\b/i.test(allowed.headers.get('access-control-allow-methods') || '')) {
    throw new Error('FAIL: trusted staging browser origin is not correctly allowlisted.');
  }
  const rejected = await preflight('https://untrusted-chat-origin.invalid');
  if (rejected.status !== 403 || rejected.headers.has('access-control-allow-origin')) {
    throw new Error('FAIL: an untrusted browser origin was not denied by the deployed edge boundary.');
  }
  return true;
}
const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  runStagingCorsCanary(process.env.ZAKARIA_STAGING_URL,process.env.ZAKARIA_STAGING_SUPABASE_URL,process.env.ZAKARIA_STAGING_PUBLIC_KEY)
    .then(()=>console.log('PASS: deployed staging CORS preflight accepts only the configured website origin. No provider call was made.'))
    .catch(err=>{console.error(err.message);process.exitCode=2;});
}
