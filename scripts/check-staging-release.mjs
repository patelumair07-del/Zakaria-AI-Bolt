/**
 * Real public-host release gate, intentionally separate from mocked/offline checks.
 * Never accepts tokens, cookies or arbitrary non-HTTPS staging destinations.
 * Returns BLOCKED (2) when no staging URL has been configured.
 */
import { pathToFileURL } from 'node:url';

export function validateStagingUrl(value) {
  if (typeof value !== 'string' || !value || value.length > 2048 || value !== value.trim()) return null;
  // Reject URL-parser normalisation (backslashes, dot-segments, empty query/fragment delimiters).
  // The only accepted raw forms are an HTTPS origin with an optional single trailing slash.
  if (!/^https:\/\/[^/?#\\]+\/?$/i.test(value)) return null;
  let url;
  try { url=new URL(value); } catch { return null; }
  if (url.protocol!=='https:' || url.username || url.password || url.search || url.hash || url.pathname!=='/' || url.port) return null;
  // This checker performs outbound CI requests. Restrict it to deployment-specific Netlify hosts; arbitrary HTTPS hosts could resolve to private infrastructure or attacker-controlled endpoints.
  if (!/^[a-z0-9][a-z0-9-]*--zakariaai\.netlify\.app$/i.test(url.hostname)) return null;
  return url.origin;
}
export function inspectStagingResponse(response, html) {
  const errors=[];
  const get=(key)=>response.headers.get(key) || '';
  if (response.status!==200) errors.push('app HTTP status must be 200');
  if (!/text\/html/i.test(get('content-type'))) errors.push('app must return HTML');
  if (!/\bno-store\b/i.test(get('cache-control'))) errors.push('app HTML must be no-store');
  if (get('x-content-type-options')!=='nosniff') errors.push('nosniff missing');
  if (get('referrer-policy')!=='no-referrer') errors.push('referrer-policy missing');
  if (get('x-frame-options')!=='DENY') errors.push('frame denial header missing');
  const csp=get('content-security-policy');
  for(const required of ["default-src 'self'", "script-src 'self'", "frame-ancestors 'none'", "object-src 'none'", "connect-src 'self'"]) if(!csp.includes(required)) errors.push(`CSP missing ${required}`);
  if (/script-src[^;]*'unsafe-inline'/.test(csp) || /'unsafe-eval'/.test(csp)) errors.push('unsafe script execution policy');
  if (!/max-age=\d+/i.test(get('strict-transport-security'))) errors.push('HSTS missing');
  if (typeof html!=='string' || !html.includes('id="root"') || !/<script[^>]*src=["']\/assets\/[^"']+\.js["']/i.test(html) || html.includes('/src/main.tsx')) errors.push('no evidence of a compiled React entrypoint');
  return errors;
}
export async function readBoundedHtml(response, maxBytes=512*1024) {
  const size=Number(response.headers.get('content-length'));
  if (Number.isFinite(size)&&size>maxBytes) throw new Error('HTML response too large');
  if (!response.body) throw new Error('Empty HTML response');
  const reader=response.body.getReader();let total=0;const chunks=[];
  try {
    while(true){const {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>maxBytes)throw new Error('HTML response too large');chunks.push(value);}
  } finally {await reader.cancel().catch(()=>{});}
  const bytes=new Uint8Array(total);let index=0;
  for(const chunk of chunks){bytes.set(chunk,index);index+=chunk.byteLength;}
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
/**
 * Verify the files linked by a production HTML shell really exist. A CDN can
 * rewrite missing /assets/ requests to index.html; merely seeing a hashed
 * filename in HTML therefore does not prove the deployed app can boot.
 * Only same-origin, content-addressed Vite assets are eligible. No custom
 * request headers, credentials, redirects or source maps are retrieved.
 */
export function extractCompiledAssets(html) {
  if (typeof html !== 'string') return null;
  const assets = new Map();
  let scriptCount = 0;
  for (const match of html.matchAll(/<script\b[^>]*>/gi)) {
    const tag = match[0];
    scriptCount++;
    const src = /\bsrc=["']([^"']+)["']/i.exec(tag)?.[1];
    // Fail closed on extra scripts, inline snippets and nomodule assets.
    if (!src || !/\btype=["']module["']/i.test(tag)) return null;
    if (!/^\/assets\/[A-Za-z0-9_/-]+-[A-Za-z0-9_-]{6,}\.js$/.test(src)) return null;
    assets.set(src, 'js');
  }
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/\brel=["']stylesheet["']/i.test(tag)) continue;
    const href = /\bhref=["']([^"']+)["']/i.exec(tag)?.[1];
    // The existing project loads a Google Fonts stylesheet separately from the
    // Vite bundle. CSP permits it; do not mistake it for a broken local asset
    // or fetch third-party fonts as part of our deployment preflight.
    if (href?.startsWith('https://fonts.googleapis.com/css2?')) continue;
    if (!href || !/^\/assets\/[A-Za-z0-9_/-]+-[A-Za-z0-9_-]{6,}\.css$/.test(href)) return null;
    assets.set(href, 'css');
  }
  const jsCount = [...assets.values()].filter(value => value === 'js').length;
  const cssCount = [...assets.values()].filter(value => value === 'css').length;
  return scriptCount === 1 && jsCount === 1 && cssCount >= 1 && assets.size <= 12 ? [...assets].map(([path, kind]) => ({ path, kind })) : null;
}
export async function validateCompiledAssets(origin, html, fetcher = fetch) {
  const assets = extractCompiledAssets(html);
  if (!assets) return ['compiled asset references missing or unsafe'];
  const errors = [];
  for (const asset of assets) {
    let response;
    try {
      response = await fetcher(origin + asset.path, {
        redirect: 'error', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(10000),
      });
    } catch { errors.push(`asset unavailable: ${asset.path}`); continue; }
    if (response.status !== 200) errors.push(`asset HTTP status invalid: ${asset.path}`);
    const type = response.headers.get('content-type') || '';
    const expectedType = asset.kind === 'js' ? /(?:javascript|ecmascript)/i : /text\/css/i;
    if (!expectedType.test(type)) errors.push(`asset MIME type invalid: ${asset.path}`);
    if (response.headers.get('x-content-type-options') !== 'nosniff') errors.push(`asset nosniff missing: ${asset.path}`);
    const cache = response.headers.get('cache-control') || '';
    if (!/\bimmutable\b/i.test(cache) || !/\bpublic\b/i.test(cache)) errors.push(`hashed asset cache policy missing: ${asset.path}`);
    const length = response.headers.get('content-length');
    if (length !== null && (!/^\d+$/.test(length) || +length <= 0 || +length > 5_000_000)) errors.push(`asset size unacceptable: ${asset.path}`);
    if (!response.body) { errors.push(`asset body missing: ${asset.path}`); continue; }
    // Read the whole bundle with a strict streaming cap. A short valid-looking
    // prefix does not prove the CDN served the entire app; truncated or
    // excessively large deployments must not get a green release gate.
    const reader = response.body.getReader();
    const prefix = []; let total = 0, prefixBytes = 0, readError = false;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = value ?? new Uint8Array();
        total += chunk.byteLength;
        if (prefixBytes < 512) {
          const first = chunk.subarray(0, 512 - prefixBytes);
          prefix.push(Buffer.from(first)); prefixBytes += first.byteLength;
        }
        if (total > 5_000_000) { errors.push(`asset streamed too large: ${asset.path}`); break; }
      }
    } catch { readError = true; errors.push(`asset body unreadable: ${asset.path}`); }
    finally { await reader.cancel().catch(() => {}); }
    // fetch() transparently decompresses gzip/br, while Content-Length can
    // still describe compressed transfer bytes. Compare only identity bodies.
    const encoded = (response.headers.get('content-encoding') || 'identity').toLowerCase();
    if ((encoded === 'identity' || encoded === '') && length !== null && /^\d+$/.test(length) && !readError && total <= 5_000_000 && total !== Number(length)) errors.push(`asset truncated or length mismatch: ${asset.path}`);
    const sample = new TextDecoder().decode(Buffer.concat(prefix));
    if (!total || /<!doctype\s+html|<html\b|<div\s+id=["']root/i.test(sample)) errors.push(`asset is empty or HTML fallback: ${asset.path}`);
  }
  return errors;
}

export async function checkStaging(url) {
  const valid=validateStagingUrl(url);
  if(!valid)throw new Error('BLOCKED: Set a canonical public HTTPS staging root URL (no path, credentials or query).');
  const response=await fetch(valid+'/',{redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});
  const html=await readBoundedHtml(response);
  const failures=inspectStagingResponse(response,html);
  if(failures.length)throw new Error('FAIL: staging host checks: '+failures.join('; '));
  const assetFailures = await validateCompiledAssets(valid, html);
  if(assetFailures.length)throw new Error('FAIL: staging assets: '+assetFailures.join('; '));
  return true;
}
const invoked=process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if(invoked){
  const url=process.env.ZAKARIA_STAGING_URL;
  if(!url){console.error('BLOCKED: ZAKARIA_STAGING_URL is not set. No deployed host was checked.');process.exitCode=2;}
  else checkStaging(url).then(()=>console.log('PASS: real HTTPS staging host served a compiled app, fetchable JS/CSS assets and required security headers. This does not verify live Supabase, provider or scholar approval.')).catch(e=>{console.error(e.message);process.exitCode=2;});
}
