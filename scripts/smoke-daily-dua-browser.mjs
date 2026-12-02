/**
 * Real Chromium acceptance for Daily Dua in the compiled React application.
 * Clipboard is instrumented; no external provider, backend or account is used.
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
const harness = String.raw`<script>
(() => {
  const state = { copied: [] };
  Object.defineProperty(navigator, "clipboard", { configurable: true,
    value: { writeText: async value => { state.copied.push(value); } } });
  Object.defineProperty(window, "isSecureContext", { configurable: true, value: true });
  const waitFor = (predicate, limit = 180) => new Promise(resolve => {
    let count = 0;
    const timer = setInterval(() => {
      count++;
      let ok = false;
      try { ok = Boolean(predicate()); } catch {}
      if (ok || count >= limit) { clearInterval(timer); resolve(ok); }
    }, 50);
  });
  const finish = (status, detail) => {
    document.documentElement.dataset.dailyDuaBrowser = status;
    document.documentElement.dataset.dailyDuaDetails = detail;
  };
  async function run() {
    const mounted = await waitFor(() => document.querySelector(".daily-dua-section") &&
      document.querySelector(".daily-dua-featured") &&
      document.querySelector(".daily-dua-library"));
    if (!mounted) return finish("fail", "daily-dua-not-mounted");
    const section = document.querySelector(".daily-dua-section");
    const status = section.querySelector('[role="status"]');
    const copy = [...section.querySelectorAll(".daily-dua-actions button")]
      .find(button => button.textContent.trim() === "Copy");
    const save = [...section.querySelectorAll(".daily-dua-actions button")]
      .find(button => /Save dua|Saved/.test(button.textContent));
    const read = [...section.querySelectorAll(".daily-dua-actions button")]
      .find(button => /Mark as read today|Read today/.test(button.textContent));
    if (!copy || !save || !read || !status) return finish("fail", "daily-dua-controls-missing");
    if (state.copied.length) return finish("fail", "clipboard-used-without-action");
    // The test viewport is a narrow phone-sized screen: reject clipped layouts
    // and undersized interactive targets rather than relying on CSS source checks.
    if (document.documentElement.scrollWidth > window.innerWidth + 1) {
      return finish("fail", "mobile-horizontal-overflow");
    }
    const mobileTargets = [...section.querySelectorAll(
      ".daily-dua-actions button, .daily-dua-navigation button, .daily-dua-filters button, .daily-dua-search input"
    )];
    if (!mobileTargets.length || mobileTargets.some(target => target.getBoundingClientRect().height < 44)) {
      return finish("fail", "mobile-target-below-44px");
    }
    const selected = section.querySelector(".daily-dua-library-card[aria-pressed='true']");
    if (!selected) return finish("fail", "initial-selection-not-announced");
    selected.click();
    if (!await waitFor(() => section.querySelector(".daily-dua-library-card[aria-pressed='true']") === selected)) {
      return finish("fail", "selected-card-state-failed");
    }
    save.click();
    if (!await waitFor(() => /Saved/.test(save.textContent) && save.getAttribute("aria-pressed") === "true")) {
      return finish("fail", "favourite-action-or-pressed-state-failed");
    }
    const favouriteFilter = [...section.querySelectorAll(".daily-dua-filters button")]
      .find(button => button.textContent.includes("Favourites"));
    if (!favouriteFilter || favouriteFilter.getAttribute("aria-pressed") !== "false") {
      return finish("fail", "favourites-filter-state-missing");
    }
    favouriteFilter.click();
    if (!await waitFor(() => favouriteFilter.getAttribute("aria-pressed") === "true" &&
      section.querySelectorAll(".daily-dua-library-card").length >= 1)) {
      return finish("fail", "favourites-filter-did-not-apply");
    }
    const category = [...section.querySelectorAll(".daily-dua-filters button")]
      .find(button => button.textContent.trim() === "Forgiveness");
    if (category) {
      category.click();
      if (!await waitFor(() => category.getAttribute("aria-pressed") === "true")) {
        return finish("fail", "category-filter-state-failed");
      }
    }
    favouriteFilter.click();
    if (!await waitFor(() => favouriteFilter.getAttribute("aria-pressed") === "false")) {
      return finish("fail", "favourites-filter-did-not-reset");
    }
    copy.click();
    if (!await waitFor(() => state.copied.length === 1 && status.textContent.includes("Dua copied to clipboard"))) {
      return finish("fail", "explicit-copy-or-success-announcement-failed");
    }
    const copied = state.copied[0];
    if (!copied.includes("Meaning:") || !copied.includes("Source:") ||
        !copied.includes("https://quran.com/")) return finish("fail", "copied-content-incomplete");
    // Exercise the genuine failure path without depending on browser clipboard permissions.
    Object.defineProperty(navigator, "clipboard", { configurable: true,
      value: { writeText: async () => { throw new Error("clipboard-denied"); } } });
    copy.click();
    if (!await waitFor(() => status.textContent.includes("Clipboard unavailable"))) {
      return finish("fail", "clipboard-failure-fallback-not-announced");
    }
    const transliteration = [...section.querySelectorAll(".daily-dua-actions button")]
      .find(button => /transliteration/i.test(button.textContent));
    if (!transliteration) return finish("fail", "transliteration-control-missing");
    transliteration.click();
    if (!await waitFor(() => !section.querySelector(".daily-dua-transliteration"))) {
      return finish("fail", "transliteration-hide-failed");
    }
    transliteration.click();
    if (!await waitFor(() => Boolean(section.querySelector(".daily-dua-transliteration")))) {
      return finish("fail", "transliteration-show-failed");
    }
    read.click();
    if (!await waitFor(() => /Read today/.test(read.textContent))) return finish("fail", "read-today-action-failed");
    const stored = Object.entries(localStorage).find(([key]) => key === "zakaria-ai.daily-dua.preferences.v1");
    if (!stored) return finish("fail", "preferences-not-stored-locally");
    const prefs = JSON.parse(stored[1]);
    if (!Array.isArray(prefs.favoriteIds) || !prefs.favoriteIds.length ||
        !Array.isArray(prefs.completedDayKeys) || !prefs.completedDayKeys.length) {
      return finish("fail", "favourite-or-completion-preference-not-persisted");
    }
    if (state.copied.length !== 1) return finish("fail", "unexpected-clipboard-side-effect");
    finish("pass", "compiled-react=pass;selection-aria=pass;favourite=pass;category-filter=pass;favourites-filter=pass;copy=pass;copy-status=pass;clipboard-fallback=pass;transliteration=pass;read-today=pass;local-preferences=pass;mobile-layout=pass;44px-targets=pass");
  }
  run().catch(error => finish("fail", "harness-error:" + (error instanceof Error ? error.message : "unknown")));
  window.__dailyDuaTestState = state;
})();
</script>`;

async function main() {
  if (!existsSync(join(dist, "index.html")) || !existsSync(join(dist, "assets"))) {
    throw new Error("BLOCKED: compiled React dist/ is required.");
  }
  const browser = selectBrowserExecutable();
  if (!browser) throw new Error("BLOCKED: real Chrome/Chromium is unavailable.");
  const index = readFileSync(join(dist, "index.html"), "utf8");
  const instrumented = index.replace("</body>", harness + "</body>");
  const mime = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".svg":"image/svg+xml", ".json":"application/json", ".png":"image/png", ".webmanifest":"application/manifest+json" };
  const server = createServer((request, response) => {
    let pathname = "/";
    try { pathname = decodeURIComponent(new URL(request.url || "/", "http://127.0.0.1").pathname); }
    catch { response.writeHead(400).end(); return; }
    const target = resolve(dist, "." + pathname);
    if (target !== dist && !target.startsWith(dist + "/")) { response.writeHead(403).end(); return; }
    if (pathname === "/" || pathname === "/index.html") {
      response.writeHead(200, { "Content-Type":"text/html", "Cache-Control":"no-store" }).end(instrumented); return;
    }
    try { response.writeHead(200, { "Content-Type":mime[extname(target)] || "application/octet-stream", "Cache-Control":"no-store" }).end(readFileSync(target)); }
    catch { response.writeHead(404).end("Not found"); }
  });
  await new Promise((ready, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", ready); });
  const profile = await mkdtemp(join(tmpdir(), "zakaria-daily-dua-"));
  const env = { ...process.env }; delete env.DBUS_SESSION_BUS_ADDRESS;
  try {
    const url = "http://127.0.0.1:" + server.address().port + "/#/tab/duas";
    const result = await new Promise(resolveProcess => {
      const child = spawn(browser, ["--headless=new","--disable-gpu","--disable-dev-shm-usage","--no-sandbox",
        "--disable-extensions","--disable-background-networking","--no-first-run","--no-default-browser-check",
        "--window-size=390,844","--virtual-time-budget=18000","--user-data-dir="+profile,"--dump-dom",url],
        { stdio:["ignore","pipe","pipe"], env, detached:process.platform!=="win32" });
      let stdout="", stderr="", timedOut=false;
      const timeout=setTimeout(()=>{timedOut=true;try{if(process.platform!=="win32"&&child.pid)process.kill(-child.pid,"SIGKILL");else child.kill("SIGKILL");}catch{try{child.kill("SIGKILL");}catch{}}},45000);
      child.stdout.on("data",chunk=>{if(stdout.length<2_000_000)stdout+=chunk;});
      child.stderr.on("data",chunk=>{if(stderr.length<20000)stderr+=chunk;});
      child.on("error",error=>{stderr+=error.message;});
      child.on("close",code=>{clearTimeout(timeout);resolveProcess({code:timedOut?124:code,stdout,stderr});});
    });
    if (result.code!==0 || !/data-daily-dua-browser="pass"/.test(result.stdout)) {
      const state=/data-daily-dua-browser="([^"]+)"/.exec(result.stdout)?.[1]||"not-recorded";
      const detail=/data-daily-dua-details="([^"]+)"/.exec(result.stdout)?.[1]||"not-recorded";
      throw new Error("Daily Dua Chromium acceptance failed (exit="+result.code+", state="+state+", detail="+detail+", htmlBytes="+result.stdout.length+", stderrBytes="+result.stderr.length+").");
    }
    console.log("PASS: compiled React Daily Dua selection, favourite/category filters and accessible pressed states.");
    console.log("PASS: copy is user-initiated, includes source context and announces success; read-today and local preferences verified.");
    console.log("LIMITS: isolated guest browser; clipboard instrumented; localStorage only; no backend, AI provider or religious-accuracy certification.");
  } finally { server.close(); await rm(profile,{recursive:true,force:true}); }
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) main().catch(error=>{console.error(error.message);process.exitCode=2;});
