/**
 * v148: operator-initiated NON-PROVIDER staging scope and request-protection
 * probe. Calls only the pinned deployed staging function. Never user text.
 *
 * THE CURRENT DEPLOYED STAGING FUNCTION IS PROVIDER-DISABLED: its AI provider
 * key is hard-coded to an empty string and optional classifier is disabled.
 * This fact was confirmed from Supabase's deployed function source during the
 * v148 audit, NOT from the GitHub source or env assumptions. If the deployed
 * function changes, re-audit before using this script.
 *
 * Unlike v147, v148 sends ONE fixed POST (which consumes a rate-limit bucket
 * and can incur normal infrastructure charges), so it requires an extra opt-in.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateZeroSpendStagingConfig,
  runZeroSpendStagingGatewayPreflight,
} from './check-v147-zero-spend-staging-gateway.mjs';

const MAX_JSON_BYTES = 4096;
export const FIXED_OFF_TOPIC_MESSAGE = 'What is the best graphics card for gaming?';

export function validateStagingScopeProbeConfig(options = {}) {
  if (options.scopeApproved !== '1') return null;
  return validateZeroSpendStagingConfig(options);
}

async function boundedResponseJson(response) {
  if (!response.body) throw new Error('FAIL: staging scope response body missing.');
  const length = response.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_JSON_BYTES)) {
    throw new Error('FAIL: staging scope response exceeded the safe size limit.');
  }
  const reader = response.body.getReader();
  const chunks = []; let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (!chunk.value) continue;
      size += chunk.value.byteLength;
      if (size > MAX_JSON_BYTES) throw new Error('FAIL: staging scope response exceeded the safe size limit.');
      chunks.push(Buffer.from(chunk.value));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  try {
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
    return data;
  } catch {
    throw new Error('FAIL: staging scope response is not valid bounded JSON.');
  }
}

export async function runStagingScopeReadinessProbe(options, fetcher = fetch) {
  const config = validateStagingScopeProbeConfig(options);
  if (!config) throw new Error('BLOCKED: both explicit staging gateway and fixed POST scope approvals are required. No request was sent.');

  // Prove CORS and gateway authentication first. No message POST if either
  // check fails; no Groq call is made by these OPTIONS/GET probes.
  await runZeroSpendStagingGatewayPreflight(options, fetcher);

  let response;
  try {
    response = await fetcher(config.endpoint, {
      method: 'POST',
      redirect: 'error', credentials: 'omit', cache: 'no-store',
      signal: AbortSignal.timeout(12_000),
      headers: {
        Origin: config.origin,
        apikey: config.key,
        Authorization: 'Bearer ' + config.key,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ message: FIXED_OFF_TOPIC_MESSAGE, history: [] }),
    });
  } catch {
    throw new Error('FAIL: staging scope POST did not reach the chat handler; no retry was attempted.');
  }

  if (response.status === 503) {
    throw new Error('BLOCKED: staging request protection is unavailable (HTTP 503). Verify trusted proxy IP headers and database rate-limit RPC before any live AI test.');
  }
  if (response.status === 429) {
    throw new Error('BLOCKED: staging rate limit rejected the fixed scope test (HTTP 429). Do not disable the protection.');
  }
  if (response.status !== 200) {
    throw new Error('FAIL: staged scope POST returned unexpected status; check gateway auth/origin and function configuration. No live AI success was claimed.');
  }
  const headers = response.headers;
  if (headers.get('access-control-allow-origin') !== config.origin ||
      !/(^|,)\s*origin\s*(,|$)/i.test(headers.get('vary') || '') ||
      !/\bno-store\b/i.test(headers.get('cache-control') || '') ||
      headers.get('x-content-type-options') !== 'nosniff' ||
      !/^application\/json(?:\s*;|\s*$)/i.test(headers.get('content-type') || '')) {
    throw new Error('FAIL: staging scope response has unsafe browser or content headers.');
  }
  const parsed = await boundedResponseJson(response);
  if (parsed.mode !== 'scope-blocked' ||
      typeof parsed.content !== 'string' ||
      !parsed.content.startsWith("I'm here to help with Islam") ||
      parsed.content.length < 35 || parsed.content.length > 1600 ||
      'source' in parsed || 'citationSafetyFallback' in parsed) {
    throw new Error('FAIL: fixed unrelated question was not deterministically blocked by staging; do not enable a paid-model canary.');
  }
  return {
    jwtCors: 'verified',
    deterministicIslamicOnlyGate: 'verified',
    requestProtection: 'one-request-accepted',
    providerResponses: 0,
    paidGroq: 'not-tested',
    readiness: 'scope-only',
  };
}

const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  runStagingScopeReadinessProbe({
    url: process.env.ZAKARIA_STAGING_SUPABASE_URL,
    key: process.env.ZAKARIA_STAGING_PUBLIC_KEY,
    expectedProjectRef: process.env.ZAKARIA_STAGING_EXPECTED_PROJECT_REF,
    allowedOrigin: process.env.ZAKARIA_STAGING_ALLOWED_ORIGIN,
    approved: process.env.ZAKARIA_STAGING_ZERO_SPEND_APPROVED,
    scopeApproved: process.env.ZAKARIA_STAGING_SCOPE_PROBE_APPROVED,
  }).then(() => {
    console.log('PASS: JWT/CORS gateway and ONE fixed non-Islamic request were blocked by the currently provider-disabled staging handler.');
    console.log('LIMITS: no paid AI answer, citations, caller-IP spoof resistance, production deployment or launch certification tested.');
  }).catch(error => {
    console.error(String(error.message).replace(/https?:\/\/[^\s]+/g, '[endpoint]'));
    process.exitCode = 2;
  });
}
