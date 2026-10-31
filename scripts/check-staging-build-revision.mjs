/**
 * Fail-closed check that deployed HTTPS staging serves the exact revision
 * requested by the GitHub workflow. Does not prove source authenticity.
 * Performs a single bounded, read-only, unauthenticated GET. No provider spend.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateStagingUrl, readBoundedHtml } from './check-staging-release.mjs';

const SHA = /^[a-f0-9]{40}$/i;
export function inspectDeployedRevision(info, expectedSha) {
  const errors = [];
  if (!SHA.test(expectedSha || '')) errors.push('expected GitHub commit missing or malformed');
  if (!info || typeof info !== 'object' || Array.isArray(info) ||
      info.schema !== 1 || info.application !== 'zakaria-ai' ||
      !['github','vercel','netlify','cloudflare'].includes(info.provenance) ||
      !SHA.test(info.commit || '')) {
    errors.push('deployed build revision is missing, invalid or local-only');
  } else if (SHA.test(expectedSha || '') && info.commit.toLowerCase() !== expectedSha.toLowerCase()) {
    errors.push('deployed build revision does not match the tested GitHub commit');
  }
  return errors;
}
export async function checkStagingBuildRevision(rawUrl, sha, fetcher = fetch) {
  const origin = validateStagingUrl(rawUrl);
  if (!origin || typeof sha !== 'string' || !SHA.test(sha)) {
    throw new Error('BLOCKED: canonical HTTPS staging URL and exact GitHub commit SHA required.');
  }
  let response;
  try {
    response = await fetcher(`${origin}/build-info.json`, {
      method: 'GET', redirect: 'error', credentials: 'omit', cache: 'no-store',
      headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10_000),
    });
  } catch { throw new Error('BLOCKED: deployed revision marker cannot be reached.'); }
  if (response.status !== 200 || !/^application\/json(?:\s*;|\s*$)/i.test(response.headers.get('content-type') || '') ||
      response.headers.get('x-content-type-options') !== 'nosniff' ||
      !/\bno-store\b/i.test(response.headers.get('cache-control') || '')) {
    throw new Error('BLOCKED: deployed revision marker missing, wrong MIME or unsafe response headers.');
  }
  let body;
  try { body = await readBoundedHtml(response, 1024); }
  catch { throw new Error('BLOCKED: deployed revision marker unreadable or oversized.'); }
  let data;
  try { data = JSON.parse(body); } catch { throw new Error('BLOCKED: deployed revision marker invalid JSON.'); }
  const failures = inspectDeployedRevision(data, sha);
  if (failures.length) throw new Error('BLOCKED: ' + failures.join('; '));
  return true;
}
const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  checkStagingBuildRevision(process.env.ZAKARIA_STAGING_URL, process.env.GITHUB_SHA)
    .then(() => console.log('PASS: deployed staging revision matches this GitHub workflow SHA (NOT a production or source-authenticity approval).'))
    .catch(error => { console.error(error.message); process.exitCode = 2; });
}
