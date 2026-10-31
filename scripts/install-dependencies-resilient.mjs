/**
 * Zakaria AI v134 — lockfile-preserving npm dependency installation.
 *
 * IMPORTANT: npm ping is not a hard prerequisite. Some registries/proxies deny
 * /-/ping while serving normal package metadata and tarballs. Do not fail a
 * potentially working npm ci just because ping fails.
 *
 * Dependencies come ONLY from the reviewed npm lockfile; no ad hoc stub
 * packages, lockfile regeneration, dependency downgrades, or silent fallbacks.
 */
import { spawnSync } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const useShell = process.platform === 'win32';
const lockfile = path.join(root, 'package-lock.json');

export function isSupportedNode(version) {
  const [major, minor] = String(version).split('.').map(Number);
  return (major === 22 && minor >= 12) || major === 24 || major >= 26;
}
export function shouldTryOnline({ dnsResolved, proxyConfigured }) {
  // A configured proxy may resolve the registry on the proxy side.
  return Boolean(dnsResolved || proxyConfigured);
}
export function isTransientNpmError(message) {
  return /EAI_AGAIN|ECONNRESET|ETIMEDOUT|EHOSTUNREACH|socket hang up|network timeout|fetch failed/i.test(String(message));
}
export function isPermanentNpmError(message) {
  return /ENOTFOUND|ENETUNREACH|ECONNREFUSED|CERT_AUTHORITY_INVALID|SELF_SIGNED_CERT|EINTEGRITY|EUSAGE/i.test(String(message));
}

function call(args, timeout = 40_000) {
  return spawnSync(npm, args, {
    cwd: root, encoding: 'utf8', timeout, shell: useShell,
    maxBuffer: 5 * 1024 * 1024,
    env: { ...process.env, npm_config_audit: 'false', npm_config_fund: 'false' },
  });
}
function sayResult(r, label) {
  if (r.stdout) process.stdout.write(r.stdout.slice(-4000));
  if (r.stderr) process.stderr.write(r.stderr.slice(-4000));
  if (r.error) console.error(`${label}: ${r.error.code || 'process error'}`);
}
async function probeRegistryHost() {
  const configured = call(['config', 'get', 'registry'], 8000);
  const raw = configured.status === 0 ? configured.stdout.trim() : 'https://registry.npmjs.org/';
  let host;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('unsafe');
    host = url.hostname;
  } catch {
    console.error('BLOCKED: npm registry must be an HTTPS URL without embedded credentials.');
    return { available: false, reason: 'invalid-registry' };
  }
  const proxyConfigured = Boolean(['HTTPS_PROXY', 'https_proxy', 'HTTP_PROXY', 'http_proxy', 'ALL_PROXY', 'all_proxy'].some(k => process.env[k]));
  const timeout = new Promise(resolve => setTimeout(() => resolve(false), 4000));
  const dnsResolved = await Promise.race([lookup(host).then(() => true, () => false), timeout]);
  console.log(`Registry hostname: ${host}; local DNS: ${dnsResolved ? 'resolved' : 'unavailable'}; proxy configured: ${proxyConfigured ? 'yes' : 'no'}`);
  return { available: shouldTryOnline({ dnsResolved, proxyConfigured }), reason: 'connectivity' };
}

async function main() {
  if (!fs.existsSync(lockfile)) {
    console.error('BLOCKED: package-lock.json missing. Restore the canonical reviewed lockfile.');
    process.exitCode = 2; return;
  }
  if (!isSupportedNode(process.versions.node)) {
    console.error(`BLOCKED: Supported Node versions are 22.12+, 24.x or 26+. Current ${process.versions.node}.`);
    process.exitCode = 2; return;
  }
  console.log('v134: installing only from the existing lockfile; npm ping is informational, not a gate.');

  const cache = call(['cache', 'ls'], 8000);
  if (cache.status === 0 && cache.stdout.trim()) {
    console.log('Found npm cache entries; attempting an exact offline install first.');
    const offline = call(['ci', '--offline', '--no-audit', '--no-fund', '--fetch-retries=0'], 60_000);
    if (!offline.error && offline.status === 0) {
      console.log('PASS: full locked npm dependencies installed offline.'); return;
    }
    console.log('npm cache is incomplete; only a complete install can pass.');
  } else console.log('npm cache is empty; offline npm ci cannot work until the cache is populated.');

  const probe = await probeRegistryHost();
  if (!probe.available) {
    console.error('BLOCKED: npm registry cannot be reached from this workspace (DNS, proxy or registry configuration).');
    console.error('Use the GitHub-hosted real-build workflow or transfer a complete trusted npm cache from a compatible network-enabled runner.');
    process.exitCode = 2; return;
  }

  const maxTries = 2;
  for (let i = 1; i <= maxTries; i++) {
    console.log(`Attempting actual npm ci ${i}/${maxTries}; no lockfile rewrite.`);
    const result = call(['ci', '--no-audit', '--no-fund', '--fetch-retries=0', '--fetch-timeout=20000', '--prefer-online'], 140_000);
    if (!result.error && result.status === 0) {
      console.log('PASS: full locked npm dependencies installed. Next run npm run typecheck && npm test && npm run build.'); return;
    }
    sayResult(result, 'npm ci');
    const output = `${result.stderr ?? ''} ${result.stdout ?? ''} ${result.error?.code ?? ''}`;
    if (isPermanentNpmError(output) || !isTransientNpmError(output) || i === maxTries) break;
    console.log('Transient error. One bounded retry is permitted.');
  }
  console.error('BLOCKED: actual npm ci did not complete. A mock, downloaded single tarball or standalone HTML is not a React build.');
  process.exitCode = 2;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
