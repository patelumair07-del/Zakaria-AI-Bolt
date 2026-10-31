/** Safe opt-in check of a DEPLOYED account-deletion origin policy.
 * OPTIONS preflight only: never sends a bearer, POST, or deletion request.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateWebOrigin } from './check-staging-chat-cors.mjs';
import { validateStagingProviderConfig } from './check-live-staging-provider.mjs';

export async function checkDeployedAccountDeletionOrigins(website, supabaseUrl, publicKey, fetcher = fetch) {
  const origin = validateWebOrigin(website);
  const project = validateStagingProviderConfig(supabaseUrl, publicKey);
  if (!origin || !project) throw new Error('BLOCKED: valid private HTTPS staging website and public Supabase configuration required.');
  const endpoint = project.origin + '/functions/v1/zakaria-account-delete';
  const preflight = (from) => fetcher(endpoint, {
    method: 'OPTIONS', credentials: 'omit', redirect: 'error', cache: 'no-store',
    headers: {
      Origin: from,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,authorization,apikey',
      apikey: publicKey,
    },
    signal: AbortSignal.timeout(10_000),
  });
  const trusted = await preflight(origin);
  if (trusted.status !== 204 || trusted.headers.get('access-control-allow-origin') !== origin ||
      !/\bOrigin\b/i.test(trusted.headers.get('vary') || '') ||
      !/\bPOST\b/i.test(trusted.headers.get('access-control-allow-methods') || '')) {
    throw new Error('FAIL: account-deletion preflight is not restricted to the trusted staging origin.');
  }
  const hostile = await preflight('https://untrusted-account-delete.invalid');
  if (hostile.status !== 403 || hostile.headers.has('access-control-allow-origin')) {
    throw new Error('FAIL: an untrusted browser origin was not denied by the account-deletion edge boundary.');
  }
  return true;
}

const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  checkDeployedAccountDeletionOrigins(process.env.ZAKARIA_STAGING_URL, process.env.ZAKARIA_STAGING_SUPABASE_URL, process.env.ZAKARIA_STAGING_PUBLIC_KEY)
    .then(() => console.log('PASS: deployed account-deletion browser origin policy verified by OPTIONS only. No account was touched.'))
    .catch(error => {console.error(error.message); process.exitCode = 2;});
}
