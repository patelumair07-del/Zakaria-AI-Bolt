/**
 * v140: Read-only proof that the deployed React entrypoint references the
 * SAME Supabase project as the private staging checks. A successful build and
 * healthy Edge Function alone cannot prove the compiled frontend is wired up.
 *
 * No authorization headers, cookies, model calls, or secrets are sent.
 * Reject CDN fallbacks, redirects, oversized bundles, and ambiguous project
 * references. This gate is intentionally strict and may need adapting if the
 * app later uses dynamic imports/runtime configuration.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateStagingUrl, extractCompiledAssets, readBoundedHtml } from './check-staging-release.mjs';
import { paidStagingApprovalIssues } from './check-paid-staging-approval.mjs';
import { validateStagingProviderConfig } from './check-live-staging-provider.mjs';

const MAX_JS_BYTES = 5 * 1024 * 1024;
const MAX_GRAPH_BYTES = 16 * 1024 * 1024;
const MAX_GRAPH_CHUNKS = 24;
const COMPILED_CHUNK = /^\/assets\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+-[A-Za-z0-9_-]{6,}\.js$/;
const CREDENTIAL_PATTERN = /\bsb_secret_[A-Za-z0-9_-]{8,}|\bgsk_[A-Za-z0-9]{20,}|\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i;

/**
 * Read only same-origin, content-addressed chunk references from Vite's
 * quoted import/dependency-map literals. This is a bounded static check, not
 * a JavaScript interpreter and not an exhaustive code-execution proof.
 */
export function extractReachableViteChunks(script, currentPath) {
  const results = new Set();
  // Vite emits ./chunk-HASH.js, /assets/chunk-HASH.js and sometimes a bare
  // quoted filename in the __vite__mapDeps table.
  for (const hit of script.matchAll(/["'`]((?:(?:\.\.?\/)+|\/assets\/)?[A-Za-z0-9_/-]+-[A-Za-z0-9_-]{6,}\.js)["'`]/g)) {
    const candidate = hit[1];
    const pathname = new URL(candidate, 'https://local.invalid' + currentPath).pathname;
    if (!COMPILED_CHUNK.test(pathname)) throw new Error('BLOCKED: invalid compiled chunk reference');
    results.add(pathname);
  }
  // Explicit external JS imports are not safe to omit from a same-origin
  // project-binding audit. Refuse rather than fetching them.
  if (/\b(?:import\s*\(|from\s*)["'`]https?:\/\//i.test(script)) {
    throw new Error('BLOCKED: external JavaScript import in deployed bundle');
  }
  return [...results];
}

/** Scan every retrieved chunk, not only the initial entrypoint. */
export function inspectDeployedBundleGraph(scripts, expectedProjectOrigin) {
  if (!Array.isArray(scripts) || scripts.length === 0 || scripts.some(x => typeof x !== 'string' || !x.length || x.length > MAX_JS_BYTES)) {
    return ['compiled JavaScript chunk graph is missing or oversized'];
  }
  const combined = scripts.join('\n');
  if (CREDENTIAL_PATTERN.test(combined)) return ['possible server credential material in deployed JavaScript chunks'];
  const origins = new Set(combined.match(SUPABASE_PROJECT) ?? []);
  if (!origins.has(expectedProjectOrigin)) return ['expected Supabase project is absent from deployed React JavaScript chunks'];
  if (origins.size !== 1) return ['deployed React chunks reference more than one Supabase project'];
  return [];
}

const SUPABASE_PROJECT = /https:\/\/[a-z0-9]{20,}\.supabase\.(?:co|in)(?![a-z0-9.-])/g;

/** Return fixed, non-sensitive status data, never the public key or bundle. */
export function inspectDeployedProjectBinding(script, expectedProjectOrigin) {
  if (typeof script !== 'string' || script.length < 1 || script.length > MAX_JS_BYTES) {
    return ['deployed JavaScript is missing or oversized'];
  }
  const origins = new Set(script.match(SUPABASE_PROJECT) ?? []);
  if (!origins.has(expectedProjectOrigin)) return ['expected Supabase project is absent from the deployed React entrypoint'];
  if (origins.size !== 1) return ['compiled React references more than one Supabase project'];
  // A static bundle with a server credential must be rejected before claiming
  // a valid project binding. The public sb_publishable_ key is not a secret.
  if (CREDENTIAL_PATTERN.test(script)) {
    return ['possible server credential material in the deployed JavaScript'];
  }
  return [];
}

export async function checkDeployedBackendBinding(webUrl, projectUrl, publicKey, expectedRef, fetcher = fetch) {
  const webOrigin = validateStagingUrl(webUrl);
  // Reuse project pinning rules but don't require a paid-canary approval: this
  // read-only operation must NEVER trigger Groq and needs no billable opt-in.
  const configIssues = paidStagingApprovalIssues({ approved: '1', expectedProjectRef: expectedRef, projectUrl });
  if (!webOrigin || configIssues.length || !validateStagingProviderConfig(projectUrl, publicKey)) {
    throw new Error('BLOCKED: valid HTTPS staging origin and project-pinned public Supabase configuration required.');
  }
  const expectedOrigin = `https://${expectedRef}.${new URL(projectUrl).hostname.endsWith('.supabase.in') ? 'supabase.in' : 'supabase.co'}`;
  const read = async (url, maxBytes, mime) => {
    let response;
    try {
      response = await fetcher(url, {
        method: 'GET', redirect: 'error', credentials: 'omit', cache: 'no-store',
        signal: AbortSignal.timeout(15_000),
      });
    } catch { throw new Error('BLOCKED: deployed React binding asset could not be fetched.'); }
    if (response.status !== 200 || response.headers.get('x-content-type-options') !== 'nosniff' ||
        !(mime === 'html' ? /^text\/html(?:\s*;|\s*$)/i : /(?:javascript|ecmascript)/i).test(response.headers.get('content-type') ?? '')) {
      throw new Error('BLOCKED: deployed React binding response is missing, redirected or has unsafe headers.');
    }
    try {
      const result = await readBoundedHtml(response, maxBytes);
      const declared = response.headers.get('content-length');
      const encoding = (response.headers.get('content-encoding') || 'identity').toLowerCase();
      if (declared !== null && (!/^\d+$/.test(declared) ||
          (encoding === 'identity' && Buffer.byteLength(result, 'utf8') !== Number(declared)))) {
        throw new Error('Content length mismatch');
      }
      if (mime === 'js' && /^\s*(?:<!doctype\s+html|<html\b|<div\s+id=[\"']root)/i.test(result)) {
        throw new Error('HTML fallback is not a compiled JavaScript file');
      }
      return result;
    } catch { throw new Error('BLOCKED: deployed React binding response is truncated, malformed, misrouted or too large.'); }
  };
  const html = await read(webOrigin + '/', 512 * 1024, 'html');
  const assets = extractCompiledAssets(html);
  const scripts = assets?.filter(a => a.kind === 'js') ?? [];
  if (scripts.length !== 1) throw new Error('BLOCKED: no single safe compiled Vite entrypoint in deployed HTML.');
  const pending = [scripts[0].path];
  const visited = new Set();
  const bundleTexts = [];
  let totalBytes = 0;
  while (pending.length) {
    if (visited.size + pending.length > MAX_GRAPH_CHUNKS) {
      throw new Error('BLOCKED: deployed JavaScript graph contains too many chunks.');
    }
    const path = pending.shift();
    if (visited.has(path)) continue;
    if (!COMPILED_CHUNK.test(path)) throw new Error('BLOCKED: unsafe compiled JavaScript path.');
    visited.add(path);
    const js = await read(webOrigin + path, MAX_JS_BYTES, 'js');
    totalBytes += Buffer.byteLength(js, 'utf8');
    if (totalBytes > MAX_GRAPH_BYTES) throw new Error('BLOCKED: deployed JavaScript chunk graph too large.');
    bundleTexts.push(js);
    for (const chunk of extractReachableViteChunks(js, path)) {
      if (!visited.has(chunk) && !pending.includes(chunk)) pending.push(chunk);
    }
  }
  const problems = inspectDeployedBundleGraph(bundleTexts, expectedOrigin);
  if (problems.length) throw new Error('BLOCKED: ' + problems.join('; '));
  return true;
}

const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  checkDeployedBackendBinding(
    process.env.ZAKARIA_STAGING_URL,
    process.env.ZAKARIA_STAGING_SUPABASE_URL,
    process.env.ZAKARIA_STAGING_PUBLIC_KEY,
    process.env.ZAKARIA_STAGING_EXPECTED_PROJECT_REF,
  ).then(() => console.log('PASS: reachable deployed React JS chunks reference exactly the pinned private staging Supabase project. No secrets, provider requests or database changes were made.'))
   .catch(error => { console.error(error.message); process.exitCode = 2; });
}
