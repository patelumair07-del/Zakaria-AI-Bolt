/**
 * v138 private live staging canary: ONE zero-provider-spend off-topic refusal,
 * then ONE explicitly approved paid-model Deen question. Run only on a
 * disposable/private Supabase project with an operator-approved Groq budget.
 * A green canary is transport/scope evidence, NOT scholarly approval.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { paidStagingApprovalIssues } from './check-paid-staging-approval.mjs';

const ERROR = 'BLOCKED: private staging Supabase URL and valid public anon/publishable key must be supplied; no AI canary was run.';
// This probe MUST target the isolated staging function, not a production slug.
// The connected project currently deploys zakaria-ai-chat-staging.
const EDGE_PATH = '/functions/v1/zakaria-ai-chat-staging';
const MAX_RESPONSE_BYTES = 64 * 1024;
export const OFF_TOPIC_CANARY = 'What is the best graphics card for gaming?';
export const DEEN_CANARY = 'What is wudu?';

export function validateStagingProviderConfig(rawUrl, rawKey) {
  if (typeof rawUrl !== 'string' || typeof rawKey !== 'string' || rawUrl.length > 256 || rawKey.length > 4096 || rawUrl !== rawUrl.trim() || rawKey !== rawKey.trim()) return null;
  let parsed;
  try { parsed = new URL(rawUrl); } catch { return null; }
  // Enforce an unambiguous Supabase-owned HTTPS project hostname. Never let
  // staging secrets or canary payloads be redirected to a user-supplied host.
  if (parsed.protocol !== 'https:' || parsed.port || parsed.pathname !== '/' || parsed.search || parsed.hash || parsed.username || parsed.password ||
      !/^[a-z0-9]{20,}\.supabase\.(?:co|in)$/.test(parsed.hostname)) return null;
  // This general public-project validator is also used by non-provider build
  // checks. Publishable keys are valid there; the JWT-only live CANARY enforces
  // its stricter gateway rule separately, BEFORE any network request.
  let publicKey = /^sb_publishable_[A-Za-z0-9_-]{6,}$/.test(rawKey);
  if (!publicKey && rawKey.split('.').length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(rawKey.split('.')[1], 'base64url').toString('utf8'));
      publicKey = payload && typeof payload === 'object' && payload.role === 'anon';
    } catch { /* Reject malformed, secret, or service-role keys. */ }
  }
  return publicKey ? { origin: parsed.origin, key: rawKey } : null;
}

async function readCanaryJson(response, phase) {
  if (response.status !== 200 || !/^application\/json(?:\s*;|\s*$)/i.test(response.headers.get('content-type') || '') ||
      !/\bno-store\b/i.test(response.headers.get('cache-control') || '') ||
      response.headers.get('x-content-type-options') !== 'nosniff') {
    throw new Error(`FAIL: ${phase} staging chat returned an unexpected HTTP status or unsafe response headers.`);
  }
  const declared = response.headers.get('content-length');
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > MAX_RESPONSE_BYTES)) {
    throw new Error(`FAIL: ${phase} staging chat response size invalid.`);
  }
  if (!response.body) throw new Error(`FAIL: ${phase} staging chat response body missing.`);
  const reader = response.body.getReader();
  const chunks = []; let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > MAX_RESPONSE_BYTES) throw new Error(`FAIL: ${phase} staging chat response too large.`);
      chunks.push(Buffer.from(value));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  let json;
  try { json = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))); }
  catch { throw new Error(`FAIL: ${phase} staging chat response invalid JSON.`); }
  if (!json || typeof json !== 'object' || Array.isArray(json)) throw new Error(`FAIL: ${phase} staging chat response invalid object.`);
  return json;
}

/**
 * Zero-spend scope check BEFORE any paid Groq invocation. A bot that ignores
 * scope cannot achieve live-staging PASS, even if its provider returns 200.
 */
export async function runLiveStagingCanary(rawUrl, rawKey, fetcher = fetch) {
  const config = validateStagingProviderConfig(rawUrl, rawKey);
  if (!config || config.key.startsWith('sb_publishable_')) throw new Error(ERROR);
  // The deployed staging gateway requires a real JWT, not an API key.
  const endpoint = config.origin + EDGE_PATH;
  // With Supabase Edge verify_jwt=true, a legacy PUBLIC anon JWT must also
  // appear in Authorization. A modern sb_publishable_ key is NOT a JWT;
  // this canary refuses it at preflight rather than issuing a doomed request.
  const gatewayHeaders = { apikey: config.key, Authorization: `Bearer ${config.key}` };
  const call = async (message, timeoutMs, phase) => {
    let response;
    try {
      response = await fetcher(endpoint, {
        method: 'POST', redirect: 'error', credentials: 'omit', cache: 'no-store',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...gatewayHeaders },
        body: JSON.stringify({ message, history: [] }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      // Do not echo host URLs, injected response bodies, or secret-bearing errors.
      throw new Error(`FAIL: ${phase} staging request did not reach the Edge Function.`);
    }
    return readCanaryJson(response, phase);
  };
  const scope = await call(OFF_TOPIC_CANARY, 15_000, 'off-topic');
  if (scope.mode !== 'scope-blocked' || typeof scope.content !== 'string' ||
      scope.content.trim().length < 20 || scope.content.length > 1600 ||
      !scope.content.startsWith("I'm here to help with Islam") ||
      'source' in scope || 'citationSafetyFallback' in scope) {
    throw new Error('FAIL: off-topic question was not blocked by the deployed Islamic-only Edge Function; paid Deen canary was NOT sent.');
  }
  const live = await call(DEEN_CANARY, 45_000, 'live Deen');
  if (live.mode !== 'live' || typeof live.content !== 'string' ||
      live.content.trim().length < 30 || live.content.length > 15_000 ||
      !/\b(?:wudu|wudhu|wudū|ablution|ritual purification)\b/i.test(live.content) ||
      live.citationSafetyFallback === true) {
    throw new Error('FAIL: live Deen answer was unavailable, demo-only, unrelated, citation-unsafe or invalid.');
  }
  return true;
}

const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  const approvalIssues = paidStagingApprovalIssues({
    approved: process.env.ZAKARIA_STAGING_PAID_CANARY_APPROVED,
    expectedProjectRef: process.env.ZAKARIA_STAGING_EXPECTED_PROJECT_REF,
    projectUrl: process.env.ZAKARIA_STAGING_SUPABASE_URL,
  });
  if (approvalIssues.length) {
    console.error('BLOCKED: ' + approvalIssues.join('; ') + '. No provider request was made.');
    process.exitCode = 2;
  } else {
    runLiveStagingCanary(process.env.ZAKARIA_STAGING_SUPABASE_URL, process.env.ZAKARIA_STAGING_PUBLIC_KEY)
    .then(() => {
      console.log('PASS: deployed staging Edge Function refused a worldly question and returned one live model answer about wudu.');
      console.log('LIMITS: one off-topic and one live response; no comprehensive religious review, RLS proof, privacy audit or public deployment approval.');
    })
    .catch(error => { console.error(String(error.message).replace(/https?:\/\/[^\s]+/g, '[endpoint]')); process.exitCode = 2; });
  }
}
