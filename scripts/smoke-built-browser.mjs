/**
 * Smoke-test the REAL built React application in a headless Chromium process.
 * No test doubles and no remote services: this proves browser mounting and
 * basic UI availability, NOT signed-in, backend, or religious correctness.
 * Run only after `npm run build` in CI or on a developer machine.
 */
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { selectBrowserExecutable } from './select-browser-executable.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Mounted v100+ HOME view; the chat page is intentionally not mounted here. */
export function verifyRenderedDom(html) {
  if (typeof html !== 'string' || html.length < 100) return false;
  return /<main\b[^>]*id=["']main-content["']/i.test(html) &&
    html.includes('id="features-title"') &&
    html.includes('id="feature-search"') &&
    (html.includes('aria-label="اردو میں پڑھیں"') || html.includes('aria-label="Switch to English"')) &&
    html.includes('aria-label="All Zakaria AI pages"') &&
    html.includes('id="mobile-page-directory"');
}

/**
 * v149: check the rendered *compiled* home (not the standalone preview).
 * The old directory remains in DOM so it can be revealed without a request;
 * it is closed by default to avoid overwhelming first-time visitors.
 */
export function verifySimpleHomeDom(html) {
  if (typeof html !== 'string' || html.length < 100) return false;
  return html.includes('id="v149-choices-title"') &&
    html.includes('Ask about Islam') &&
    html.includes('Explore &amp; learn') &&
    html.includes('Reflect today') &&
    html.includes('Community &amp; the masjid') &&
    html.includes('class="v149-tools-disclosure"') &&
    !/<details class="v149-tools-disclosure"[^>]*\sopen(?:=|>|\s)/i.test(html) &&
    html.includes('See all tools') &&
    html.includes('href="#/tab/chat"');
}

/** Chat must exist on its OWN route, not be required on the Home screen. */
export function verifyChatDom(html) {
  if (typeof html !== 'string' || html.length < 100) return false;
  return /<main\b[^>]*id=["']main-content["']/i.test(html) &&
    html.includes('id="chat"') &&
    html.includes('id="chat-input"') &&
    html.includes('id="chat-history-opt-in"') &&
    html.includes('Off by default.');
}

/** v151 checks that the mounted real chat is conversation-first and settings are optional. */
export function verifySimplerChatDom(html) {
  if (!verifyChatDom(html)) return false;
  const conversationAt = html.indexOf('class="v151-conversation"');
  const composerAt = html.indexOf('id="chat-input"');
  return conversationAt >= 0 && composerAt > conversationAt &&
    html.includes('class="v151-chat-settings"') &&
    html.includes('Context sharing OFF') &&
    html.includes('Answer style, context &amp; privacy');
}

/** v151 opens the actual non-main student page, not a simulated HTML fixture. */
export function verifyStudentStudyDom(html) {
  return typeof html === 'string' && html.length > 100 &&
    html.includes('id="tab-panel-learning-goals"') &&
    html.includes('id="student-study-heading"') &&
    html.includes('Hifz') && html.includes('Alim / Alimiyyah') &&
    html.includes('Sanatayn') && html.includes('Qur') &&
    html.includes('Card 1 of 5') &&
    html.includes('Reveal guidance') &&
    html.includes('Explain step by step') &&
    html.includes('Quiz me, one question at a time');
}

/**
 * All seven user-requested pages must mount their own React panel and selected
 * navigation link. This checks COMPILED output, never the offline HTML preview.
 */
export const MAIN_BROWSER_ROUTES = Object.freeze([
  ['daily-deen', 'Daily Reflection'],
  ['journey', 'Your Journey'],
  ['chat', 'Ask Zakaria AI'],
  ['explore', 'Explore'],
  ['how-it-works', 'How It Works'],
  ['updates', 'Community'],
  ['start-here', 'Start Here'],
]);
export const MAIN_BROWSER_HEADINGS = Object.freeze({
  'daily-deen': 'A quieter moment, every day.',
  journey: 'Every small step matters.',
  chat: 'Better questions. Clearer learning.',
  explore: 'Follow your curiosity.',
  'how-it-works': 'Know what you can trust.',
  updates: 'Community begins with people.',
  'start-here': 'Find your starting point.',
});
export function verifyPrimaryPageDom(html, id, label) {
  if (typeof html !== 'string' || html.length < 100 || !MAIN_BROWSER_ROUTES.some(([route]) => route === id)) return false;
  // Chromium --dump-dom HTML-escapes attributes, so keep these checks literal.
  return /<main\b[^>]*id=["']main-content["']/i.test(html) &&
    html.includes(`id="tab-panel-${id}"`) &&
    html.includes('aria-label="Seven main pages"') &&
    html.includes(`href="#/tab/${id}"`) &&
    html.includes('aria-current="page"') &&
    html.includes(`aria-label="${label} page"`) &&
    html.includes(`<h1>${MAIN_BROWSER_HEADINGS[id]}</h1>`) &&
    (id !== 'chat' || verifyChatDom(html));
}

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = join(root, 'dist');
const fileTypes = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

function resolveBrowser() { return selectBrowserExecutable(); }

async function main() {
  if (!existsSync(join(dist, 'index.html')) || !existsSync(join(dist, 'assets'))) {
    throw new Error('BLOCKED: No compiled React app in dist/. Run npm ci and npm run build first. Standalone HTML preview is not an acceptable replacement.');
  }
  const browser = resolveBrowser();
  if (!browser) throw new Error('BLOCKED: Chromium/Chrome not available. No real browser test was performed.');
  let servedRequests = 0;
  const server = createServer((req, res) => {
    servedRequests += 1;
    const path = new URL(req.url || '/', 'http://localhost').pathname;
    let decoded;
    try { decoded = decodeURIComponent(path); } catch { res.writeHead(400).end(); return; }
    const target = resolve(dist, `.${decoded}`);
    if (target !== dist && !target.startsWith(dist + '/')) { res.writeHead(403).end(); return; }
    const file = existsSync(target) && !decoded.endsWith('/') ? target : join(dist, 'index.html');
    try {
      res.writeHead(200, { 'Content-Type': fileTypes[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(readFileSync(file));
    } catch { res.writeHead(404).end('Not found'); }
  });
  await new Promise((resolveReady, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolveReady);
  });
  const url = `http://127.0.0.1:${server.address().port}/`;
  try {
    // Prove the local HTTP origin responds before involving Chromium. This
    // separates a harness/server failure from a browser-startup failure.
    const probe = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const probeHtml = await probe.text();
    if (!probe.ok || probeHtml.length < 100 || !probeHtml.includes('/assets/')) {
      throw new Error(`Browser harness HTTP preflight failed (status=${probe.status}, htmlBytes=${probeHtml.length}).`);
    }
    // Exclude the successful Node preflight from browser request diagnostics.
    servedRequests = 0;
    // Each route gets a disposable browser profile, avoiding leaked Chromium
    // subprocess locks from earlier routes on overloaded GitHub runners.
    const loadDom = async (urlToLoad) => {
      const pageProfile = await mkdtemp(join(tmpdir(), 'zakaria-browser-page-'));
      const browserEnv = { ...process.env };
      delete browserEnv.DBUS_SESSION_BUS_ADDRESS; // Invalid CI D-Bus addresses delay startup.
      try { return await new Promise((resolveProcess) => {
      const child = spawn(browser, [
        '--headless=new', '--disable-gpu', '--disable-dev-shm-usage', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
        '--disable-extensions', '--disable-background-networking', '--timeout=15000',
        '--virtual-time-budget=3500', `--user-data-dir=${pageProfile}`, '--dump-dom', urlToLoad,
      ], { stdio: ['ignore', 'pipe', 'pipe'], env: browserEnv, detached: process.platform !== 'win32' });
      let out = '', err = '', timedOut = false;
      const timeout = setTimeout(() => {
        timedOut = true;
        try { if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGKILL');
          else child.kill('SIGKILL'); } catch { try { child.kill('SIGKILL'); } catch {} }
      }, 30_000);
      child.stdout.on('data', (chunk) => { if (out.length < 2_000_000) out += chunk; });
      child.stderr.on('data', (chunk) => { if (err.length < 100_000) err += chunk; });
      child.on('error', (error) => { err += error.message; });
      child.on('close', (exitCode) => { clearTimeout(timeout); resolveProcess({ stdout: out, stderr: err, code: timedOut ? 124 : exitCode }); });
      }); } finally { await rm(pageProfile, { recursive: true, force: true }); }
    };
    // Chromium can sporadically fail before its first localhost request on a
    // busy hosted runner. Retry only that transport/startup signature; never
    // retry a rendered-page assertion or an app/network response failure.
    const loadHomeWithStartupRetry = async () => {
      let result;
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        result = await loadDom(url);
        if (result.code !== 124 || result.stdout.length > 0) return { ...result, attempts: attempt };
        if (attempt < 3) await new Promise(resolveRetry => setTimeout(resolveRetry, 750 * attempt));
      }
      return { ...result, attempts: 3 };
    };
    const home = await loadHomeWithStartupRetry();
    if (home.code !== 0 || !verifyRenderedDom(home.stdout) || !verifySimpleHomeDom(home.stdout)) {
      // Only report bounded, structural diagnostics; never dump page contents,
      // raw URLs, authenticated responses, or environment/config values.
      const title = /<title>([^<]{0,100})<\/title>/i.exec(home.stdout)?.[1] ?? '(no title)';
      const hasRoot = /id=["']root["']/.test(home.stdout);
      const hasMain = /id=["']main-content["']/.test(home.stdout);
      const hasFeatures = home.stdout.includes('id="features-title"');
      const chromeNetworkError = /chrome-error|ERR_CONNECTION|ERR_PROXY|ERR_TUNNEL|ERR_BLOCKED|ERR_FAILED/.test(home.stdout + home.stderr);
      const stderrTail = home.stderr.slice(-500).replace(/[\r\n]+/g, ' ').replace(/[^\x20-\x7E]/g, '?');
      throw new Error(`Browser smoke failed on Home (exit ${home.code}); title=${JSON.stringify(title)}; root=${hasRoot}; main=${hasMain}; features=${hasFeatures}; chromeNetworkError=${chromeNetworkError}; htmlBytes=${home.stdout.length}; stderrBytes=${home.stderr.length}; attempts=${home.attempts ?? 1}; browserRequests=${servedRequests}; stderrTail=${JSON.stringify(stderrTail)}.`);
    }
    const chat = await loadDom(`${url}#/tab/chat`);
    if (chat.code !== 0 || !verifyChatDom(chat.stdout) || !verifySimplerChatDom(chat.stdout)) {
      throw new Error(`Browser smoke failed on Chat (exit ${chat.code}); the separate chat composer or opt-in control did not mount. stderr length ${chat.stderr.length}.`);
    }
    for (const [route, label] of MAIN_BROWSER_ROUTES) {
      const page = route === 'chat' ? chat : await loadDom(`${url}#/tab/${route}`);
      if (page.code !== 0 || !verifyPrimaryPageDom(page.stdout, route, label)) {
        throw new Error(`Browser smoke failed on ${label} (exit ${page.code}); the actual dedicated route or selected link did not render.`);
      }
      console.log(`PASS: compiled React route ${label} mounted in Chromium.`);
    }
    const student = await loadDom(`${url}#/tab/learning-goals`);
    if (student.code !== 0 || !verifyStudentStudyDom(student.stdout)) {
      throw new Error(`Browser smoke failed on Student Study Hub (exit ${student.code}); v151 self-review panel did not mount.`);
    }
    console.log('PASS: Real v151 student study hub mounted in compiled React Chromium.');
    console.log('PASS: Compiled React v149 simplified Home and all seven requested main pages mounted in Chromium.');
    console.log('LIMITS: Browser mounting does not verify taps, real mobile usability, Supabase, provider answers, or Islamic facts.');
  } finally {
    server.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => { console.error(error.message); process.exitCode = 2; });
}
