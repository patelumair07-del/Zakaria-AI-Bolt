/**
 * Real Chromium interaction checks for the compiled React navigation.
 * Tests mobile menu Escape/route selection, desktop More disclosure and skip-link
 * focus. No account, provider, database or external service is contacted.
 */
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { selectBrowserExecutable } from "./select-browser-executable.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dist = join(root, "dist");
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const harness = `<script>
(() => {
  const waitFor = predicate => new Promise(resolve => {
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      let ready = false;
      try { ready = Boolean(predicate()); } catch {}
      if (ready || attempts >= 100) {
        clearInterval(timer);
        resolve(ready);
      }
    }, 50);
  });
  const record = (name, values) => {
    const checks = Object.entries(values).map(([key, value]) => key + "=" + Boolean(value)).join(";");
    document.documentElement.dataset[name + "Details"] = checks;
    document.documentElement.dataset[name] = Object.values(values).every(Boolean) ? "pass" : "fail";
  };
  const escape = () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  async function settleInitialReactEffects() {
    const routeReady = await waitFor(() =>
      document.title === "Home | Zakaria AI" &&
      document.getElementById("main-content") &&
      document.getElementById("tab-panel-home")
    );
    if (!routeReady) return false;
    // Header's initial passive effects close disclosures. Do not race those
    // effects by clicking a native summary as soon as its first DOM exists.
    await new Promise(resolve => setTimeout(resolve, 500));
    return true;
  }
  async function mobile() {
    const settled = await settleInitialReactEffects();
    const toggleReady = settled && await waitFor(() => document.querySelector(".mobile-page-toggle") && document.getElementById("mobile-page-directory"));
    const toggle = document.querySelector(".mobile-page-toggle");
    const directory = document.getElementById("mobile-page-directory");
    if (!toggleReady) { record("mobileNavigation", { toggleReady: false }); return; }
    toggle.click();
    const opened = await waitFor(() => toggle.getAttribute("aria-expanded") === "true" && !directory.hidden);
    escape();
    const escaped = await waitFor(() => toggle.getAttribute("aria-expanded") === "false" && directory.hidden);
    const escapeFocus = document.activeElement === toggle;
    toggle.click();
    const reopened = await waitFor(() => toggle.getAttribute("aria-expanded") === "true" && !directory.hidden);
    const explore = [...directory.querySelectorAll("a.mobile-page-link")].find(link => link.getAttribute("href") === "#/tab/explore");
    if (explore) explore.click();
    const main = document.getElementById("main-content");
    const navigated = await waitFor(() => location.hash === "#/tab/explore" && directory.hidden && document.activeElement === main);
    const routeHash = location.hash;
    document.querySelector(".v102-skip-link")?.click();
    const skipFocus = document.activeElement === main && location.hash === routeHash;
    record("mobileNavigation", { opened, escaped, escapeFocus, reopened, routeLinkFound: Boolean(explore), navigated, skipFocus });
  }
  async function desktop() {
    const settled = await settleInitialReactEffects();
    const ready = settled && await waitFor(() =>
      document.querySelector(".v149-more-nav") &&
      document.querySelector(".v102-skip-link")
    );
    const more = document.querySelector(".v149-more-nav");
    const summary = more?.querySelector("summary");
    if (!ready || !summary) { record("desktopNavigation", { ready: false }); return; }
    // Establish a known closed baseline after React's initial effects finish.
    more.open = false;
    summary.click();
    const opened = await waitFor(() => more.open);
    escape();
    const escaped = await waitFor(() => !more.open);
    const escapeFocus = document.activeElement === summary;
    summary.click();
    const reopened = await waitFor(() => more.open);
    const how = more.querySelector('a[href="#/tab/how-it-works"]');
    if (how) how.click();
    const main = document.getElementById("main-content");
    const navigated = await waitFor(() => location.hash === "#/tab/how-it-works" && !more.open && document.activeElement === main);
    const routeHash = location.hash;
    document.querySelector(".v102-skip-link")?.click();
    const skipFocus = document.activeElement === main && location.hash === routeHash;
    record("desktopNavigation", { opened, escaped, escapeFocus, reopened, routeLinkFound: Boolean(how), navigated, skipFocus });
  }
  const isMobile = window.matchMedia("(max-width: 760px)").matches;
  const mode = isMobile ? "mobileNavigation" : "desktopNavigation";
  (isMobile ? mobile() : desktop()).catch(error => {
    record(mode, { harnessException: false });
    document.documentElement.dataset[mode + "Error"] =
      error instanceof Error ? error.message.slice(0, 180) : "unknown harness exception";
  });
})();
</script>`;

async function run(browser, url, width, height) {
  const profile = await mkdtemp(join(tmpdir(), "zakaria-navigation-browser-"));
  const env = { ...process.env };
  delete env.DBUS_SESSION_BUS_ADDRESS;
  try {
    const result = await new Promise(resolveProcess => {
      const child = spawn(browser, [
        "--headless=new", "--disable-gpu", "--disable-dev-shm-usage", "--no-sandbox",
        "--disable-extensions", "--disable-background-networking", "--no-first-run",
        "--no-default-browser-check", `--window-size=${width},${height}`,
        "--virtual-time-budget=12000", `--user-data-dir=${profile}`, "--dump-dom", url,
      ], { stdio: ["ignore", "pipe", "pipe"], env, detached: process.platform !== "win32" });
      let stdout = "", stderr = "", timedOut = false;
      const timeout = setTimeout(() => {
        timedOut = true;
        try { if (process.platform !== "win32" && child.pid) process.kill(-child.pid, "SIGKILL"); else child.kill("SIGKILL"); }
        catch { try { child.kill("SIGKILL"); } catch {} }
      }, 40_000);
      child.stdout.on("data", chunk => { if (stdout.length < 2_000_000) stdout += chunk; });
      child.stderr.on("data", chunk => { if (stderr.length < 20_000) stderr += chunk; });
      child.on("error", error => { stderr += error.message; });
      child.on("close", code => { clearTimeout(timeout); resolveProcess({ code: timedOut ? 124 : code, stdout, stderr }); });
    });
    const key = width <= 760 ? "mobileNavigation" : "desktopNavigation";
    const state = new RegExp('data-' + key.replace(/[A-Z]/g, c => "-" + c.toLowerCase()) + '="([^"]+)"').exec(result.stdout)?.[1] || "not-recorded";
    const suffix = key.replace(/[A-Z]/g, c => "-" + c.toLowerCase());
    const details = new RegExp('data-' + suffix + '-details="([^"]+)"').exec(result.stdout)?.[1] || "not-recorded";
    const harnessError = new RegExp('data-' + suffix + '-error="([^"]+)"').exec(result.stdout)?.[1] || "none";
    if (result.code !== 0 || state !== "pass") {
      throw new Error(`${key} real-browser interaction failed (exit=${result.code}, state=${state}, checks=${details}, harnessError=${harnessError}, htmlBytes=${result.stdout.length}, stderrBytes=${result.stderr.length}).`);
    }
    console.log(`PASS: ${key} real Chromium interaction checks: ${details}`);
  } finally { await rm(profile, { recursive: true, force: true }); }
}

async function main() {
  if (!existsSync(join(dist, "index.html")) || !existsSync(join(dist, "assets"))) throw new Error("BLOCKED: compiled React dist/ is required.");
  const browser = selectBrowserExecutable();
  if (!browser) throw new Error("BLOCKED: real Chrome/Chromium is unavailable.");
  const index = readFileSync(join(dist, "index.html"), "utf8");
  if (!index.includes("</body>")) throw new Error("Compiled index.html has no closing body tag.");
  const instrumented = index.replace("</body>", harness + "</body>");
  const server = createServer((request, response) => {
    let pathname = "/";
    try { pathname = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname); }
    catch { response.writeHead(400).end(); return; }
    const target = resolve(dist, "." + pathname);
    if (target !== dist && !target.startsWith(dist + "/")) { response.writeHead(403).end(); return; }
    if (pathname === "/" || pathname === "/index.html") {
      response.writeHead(200, { "Content-Type": "text/html", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }).end(instrumented);
      return;
    }
    try { response.writeHead(200, { "Content-Type": mime[extname(target)] || "application/octet-stream", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }).end(readFileSync(target)); }
    catch { response.writeHead(404).end("Not found"); }
  });
  await new Promise((resolveReady, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolveReady); });
  try {
    const base = `http://127.0.0.1:${server.address().port}/`;
    await run(browser, base + "#/tab/home", 390, 844);
    await run(browser, base + "#/tab/home", 1365, 900);
    console.log("PASS: real compiled React mobile and desktop navigation focus interactions.");
  } finally { server.close(); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 2; });
}
