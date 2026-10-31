/**
 * v147: zero-Groq-spend, opt-in LIVE staging gateway preflight.
 *
 * Only two request methods are possible: OPTIONS and GET. The Edge handler
 * rejects GET with 405 before any rate-limit check or provider call; OPTIONS
 * checks the approved browser-origin CORS policy. No user chat, body, POST,
 * model call, secret key, or browser session is needed.
 *
 * The operator must pin the exact Supabase staging project, public anon JWT,
 * and expected private website origin. This script does NOT test IP trust,
 * rate-limiting, Islamic scope, real chat, provider configuration, or Groq.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateStagingProviderConfig } from './check-live-staging-provider.mjs';

const STAGING_PATH = '/functions/v1/zakaria-ai-chat-staging';
const ERROR = 'BLOCKED: approved private staging gateway configuration is missing or invalid. No network request was sent.';

function normalizeAllowedOrigin(raw) {
  if (typeof raw !== 'string' || !raw || raw.length > 253 || raw.trim() !== raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' || u.username || u.password || u.port ||
        u.pathname !== '/' || u.search || u.hash || u.origin !== raw ||
        !/^[a-z0-9.-]+$/.test(u.hostname)) return null;
    return raw;
  } catch {
    return null;
  }
}

export function validateZeroSpendStagingConfig({ url, key, expectedProjectRef, allowedOrigin, approved } = {}) {
  if (approved !== '1') return null;
  const config = validateStagingProviderConfig(url, key);
  // verify_jwt=true: modern publishable keys are not JWTs. Never send
  // private sb_secret/service-role keys to an untrusted preflight destination.
  if (!config || config.key.startsWith('sb_publishable_') ||
      config.key.split('.').length !== 3) return null;
  if (typeof expectedProjectRef !== 'string' ||
      !/^[a-z0-9]{20,32}$/.test(expectedProjectRef) ||
      new URL(config.origin).hostname !== expectedProjectRef + '.supabase.co' &&
      new URL(config.origin).hostname !== expectedProjectRef + '.supabase.in') return null;
  const origin = normalizeAllowedOrigin(allowedOrigin);
  if (!origin) return null;
  return { endpoint: config.origin + STAGING_PATH, key: config.key, origin };
}

function assertGatewayHeaders(response, origin, phase) {
  if (response.headers.get('access-control-allow-origin') !== origin ||
      !/(^|,)\s*origin\s*(,|$)/i.test(response.headers.get('vary') || '') ||
      !/\bno-store\b/i.test(response.headers.get('cache-control') || '') ||
      response.headers.get('x-content-type-options') !== 'nosniff') {
    throw new Error('FAIL: ' + phase + ' staging browser origin or security response headers are invalid.');
  }
}

export async function runZeroSpendStagingGatewayPreflight(options, fetcher = fetch) {
  const config = validateZeroSpendStagingConfig(options);
  if (!config) throw new Error(ERROR);
  const baseHeaders = {
    Origin: config.origin,
    apikey: config.key,
    Authorization: 'Bearer ' + config.key,
  };
  const fetchSafe = async (method, headers) => {
    try {
      return await fetcher(config.endpoint, {
        method,
        headers,
        redirect: 'error',
        cache: 'no-store',
        credentials: 'omit',
        signal: AbortSignal.timeout(12_000),
      });
    } catch {
      // No endpoint URL, body, credentials or native fetch exception is logged.
      throw new Error('FAIL: staging gateway did not accept the ' + method + ' preflight request.');
    }
  };

  // A REAL browser preflight contains the Origin and requested header NAMES,
  // not the JWT or apikey values. Never add credentials to OPTIONS here:
  // doing so could hide a genuine browser-only 401 at verify_jwt=true.
  const optionsResponse = await fetchSafe('OPTIONS', {
    Origin: config.origin,
    'Access-Control-Request-Method': 'POST',
    'Access-Control-Request-Headers': 'authorization,apikey,content-type',
  });
  if (optionsResponse.status !== 204) {
    throw new Error('FAIL: staging CORS preflight was not accepted (HTTP ' +
      (optionsResponse.status === 401 ? '401 authentication' :
       optionsResponse.status === 403 ? '403 origin-denied' : 'unexpected') + '). No GET was attempted.');
  }
  assertGatewayHeaders(optionsResponse, config.origin, 'OPTIONS');
  const methods = optionsResponse.headers.get('access-control-allow-methods') || '';
  const headers = optionsResponse.headers.get('access-control-allow-headers') || '';
  if (!/\bPOST\b/i.test(methods) || !/\bOPTIONS\b/i.test(methods) ||
      !['authorization','apikey','content-type'].every(h =>
        new RegExp('(?:^|,)\\s*' + h + '\\s*(?:,|$)', 'i').test(headers))) {
    throw new Error('FAIL: staging preflight does not allow required chat method and headers.');
  }

  // The installed Edge handler has method != POST => 405 BEFORE any paid AI
  // or rate-limit logic. This validates that the JWT passed the gateway.
  const getResponse = await fetchSafe('GET', { ...baseHeaders, Accept: 'application/json' });
  if (getResponse.status !== 405) {
    throw new Error('FAIL: GET did not reach the deployed staging handler safely (HTTP ' +
      (getResponse.status === 401 ? '401 authentication' :
       getResponse.status === 403 ? '403 origin-denied' : 'unexpected') + ').');
  }
  assertGatewayHeaders(getResponse, config.origin, 'GET');
  return {
    cors: 'verified',
    jwtGateway: 'verified',
    providerRequests: 0,
    chatRequests: 0,
    ipRateLimit: 'not-tested',
    status: 'gateway-only',
  };
}

const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  runZeroSpendStagingGatewayPreflight({
    url: process.env.ZAKARIA_STAGING_SUPABASE_URL,
    key: process.env.ZAKARIA_STAGING_PUBLIC_KEY,
    expectedProjectRef: process.env.ZAKARIA_STAGING_EXPECTED_PROJECT_REF,
    allowedOrigin: process.env.ZAKARIA_STAGING_ALLOWED_ORIGIN,
    approved: process.env.ZAKARIA_STAGING_ZERO_SPEND_APPROVED,
  }).then(() => {
    console.log('PASS: deployed staging JWT gateway and exact private-origin CORS accepted two zero-provider-cost requests.');
    console.log('LIMITS: no POST, chat, rate-limit/IP trust, Islam-only answer, Groq, production domain or public-launch approval tested.');
  }).catch(error => {
    console.error(String(error.message).replace(/https?:\/\/[^\s]+/g, '[endpoint]'));
    process.exitCode = 2;
  });
}
