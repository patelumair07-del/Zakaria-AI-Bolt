/**
 * v95 REAL HTTPS staging-browser release gate.
 * Only run after check-staging-release.mjs has confirmed compiled assets and
 * security headers. Does NOT send an AI request or use an authenticated account.
 * A fresh headless Chrome/Chromium profile loads the deployed HTML and assets.
 * Missing browser, blocked network, unmounted React UI, or failure is BLOCKED.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateStagingUrl } from './check-staging-release.mjs';
import { verifyRenderedDom, verifyChatDom } from './smoke-built-browser.mjs';

export function inspectDeployedBrowserDom(homeHtml, chatHtml) {
  if (typeof homeHtml !== 'string' || homeHtml.length > 2_000_000 ||
      typeof chatHtml !== 'string' || chatHtml.length > 2_000_000) {
    return ['staging browser output missing or oversized'];
  }
  const issues = [];
  if (!verifyRenderedDom(homeHtml)) issues.push('deployed Home React feature directory not mounted');
  if (!verifyChatDom(chatHtml)) issues.push('deployed Chat React composer or consent option not mounted');
  if (/<(?:main|body)[^>]*>\s*\b(?:application error|internal server error)\b/i.test(homeHtml + chatHtml)) {
    issues.push('application error displayed');
  }
  const historyCheckbox = [...chatHtml.matchAll(/<input\b[^>]*>/gi)]
    .map(match => match[0])
    .find(tag => /\bid=["']chat-history-opt-in["']/i.test(tag));
  if (!historyCheckbox || !/\btype=["']checkbox["']/i.test(historyCheckbox)) {
    issues.push('chat-history privacy opt-in checkbox missing');
  } else if (/\bchecked(?=\s|=|\/?>)/i.test(historyCheckbox)) {
    issues.push('chat-history sharing appears enabled by default');
  }
  if (!chatHtml.includes('Send recent chat context with my next questions') || !chatHtml.includes('Off by default.')) {
    issues.push('chat-history consent disclosure missing');
  }
  return issues;
}

export function selectStagingBrowser(candidates = [process.env.ZAKARIA_TEST_BROWSER, 'chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
  for (const binary of candidates) {
    if (!binary) continue;
    const r = spawnSync(binary, ['--version'], { timeout: 3000, encoding: 'utf8' });
    if (r.status === 0) return binary;
  }
  return null;
}

export async function runDeployedBrowser(url) {
  const origin = validateStagingUrl(url);
  if (!origin) throw new Error('BLOCKED: canonical HTTPS staging hostname required, without path, query, IP or credentials.');
  const browser = selectStagingBrowser();
  if (!browser) throw new Error('BLOCKED: Chrome/Chromium missing: live staging DOM was not verified.');
  const profile = await mkdtemp(join(tmpdir(), 'zakaria-staging-browser-'));
  try {
    const loadDom = async (urlToLoad) => new Promise(resolveResult => {
      const child = spawn(browser, [
        '--headless', '--disable-gpu', '--disable-dev-shm-usage', '--no-sandbox',
        '--no-first-run', '--disable-extensions', '--disable-background-networking',
        '--disable-sync', '--no-default-browser-check', '--hide-scrollbars',
        '--virtual-time-budget=5000', `--user-data-dir=${profile}`, '--dump-dom', urlToLoad,
      ], { stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '', stderr = '', timedOut = false;
      const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, 22_000);
      child.stdout.on('data', chunk => { if (stdout.length < 2_000_000) stdout += chunk; });
      child.stderr.on('data', chunk => { if (stderr.length < 20_000) stderr += chunk; });
      child.on('error', error => { stderr += error.message; });
      child.on('close', code => { clearTimeout(timer); resolveResult({ stdout, code: timedOut ? 124 : code }); });
    });
    const home = await loadDom(origin + '/');
    const chat = await loadDom(origin + '/#/tab/chat');
    if (home.code !== 0 || chat.code !== 0) {
      throw new Error(`BLOCKED: deployed Chromium Home/Chat smoke exited ${home.code}/${chat.code}; inspect staging host locally.`);
    }
    const issues = inspectDeployedBrowserDom(home.stdout, chat.stdout);
    if (issues.length) throw new Error('FAIL: deployed browser DOM: ' + issues.join('; '));
    return true;
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}
const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  if (!process.env.ZAKARIA_STAGING_URL) {
    console.error('BLOCKED: ZAKARIA_STAGING_URL missing. No deployed staging browser test was run.');
    process.exitCode = 2;
  } else {
    runDeployedBrowser(process.env.ZAKARIA_STAGING_URL).then(() => {
      console.log('PASS: Real deployed staging React app mounted in an isolated headless Chromium browser.');
      console.log('LIMITS: No sign-in, Groq, actual Islamic-source correctness or database RLS tested.');
    }).catch(error => { console.error(error.message); process.exitCode = 2; });
  }
}
