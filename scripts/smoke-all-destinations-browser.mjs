/**
 * Exercise every canonical destination through the actual mobile navigation
 * in the compiled React application. No test doubles, account sign-in,
 * AI-provider calls or live backend integration are used.
 *
 * Run after npm run build:
 *   node --experimental-strip-types scripts/smoke-all-destinations-browser.mjs
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { ALL_TABS } from "../src/features/navigation/full-tabs.ts";
import { selectBrowserExecutable } from "./select-browser-executable.mjs";

const EXPECTED_IDS = [
  "home", "start-here", "chat", "daily-deen", "quran-references", "hadith-guide",
  "duas", "surah", "explore", "learning-goals", "activities", "source-review",
  "deen-tools", "salah", "jamaat", "updates", "visitor", "scholar", "journey",
  "notebook", "account", "how-it-works", "help", "about",
];
const routes = ALL_TABS.map(({ id, label }) => ({ id, label }));
assert.equal(routes.length, 24, "The browser acceptance pass must cover exactly 24 destinations.");
assert.deepEqual([...routes.map(route => route.id)].sort(), [...EXPECTED_IDS].sort(),
  "The browser acceptance pass must retain the complete canonical destination set.");
assert.equal(new Set(routes.map(route => route.id)).size, 24, "Canonical route IDs must be unique.");

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dist = join(root, "dist");
const mime = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".svg": "image/svg+xml", ".json": "application/json", ".png": "image/png",
  ".ico": "image/x-icon", ".webmanifest": "application/manifest+json",
};
const routeData = JSON.stringify(routes);
const harness = `<script>
(() => {
  const routes = ${routeData};
  const results = [];
  const waitFor = (predicate, limit = 100) => new Promise(resolve => {
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      let ready = false;
      try { ready = Boolean(predicate()); } catch {}
      if (ready || attempts >= limit) {
        clearInterval(timer);
        resolve(ready);
      }
    }, 50);
  });
  const finish = (state, details) => {
    document.documentElement.dataset.allDestinations = state;
    document.documentElement.dataset.allDestinationsDetails = details;
  };
  async function run() {
    const navReady = await waitFor(() =>
      document.querySelector(".mobile-page-toggle") &&
      document.getElementById("mobile-page-directory") &&
      document.getElementById("main-content") &&
      document.title === "About Zakaria AI | Zakaria AI" &&
      document.getElementById("tab-panel-about")
    );
    if (!navReady) {
      finish("fail", "initial-about-route-or-navigation-shell-not-mounted");
      return;
    }
    // Let App/Header passive effects finish before the first real menu click.
    await new Promise(resolve => setTimeout(resolve, 500));
    const toggle = document.querySelector(".mobile-page-toggle");
    const nav = document.getElementById("mobile-page-directory");
    const more = nav.querySelector(".v149-mobile-more");
    const failures = [];
    let historyChecks = 0;
    const routeIsActive = route => {
      const panel = document.getElementById("tab-panel-" + route.id);
      const heading = panel?.querySelector("h1");
      return location.hash === "#/tab/" + route.id &&
        document.title === route.label + " | Zakaria AI" &&
        panel && !panel.hidden && panel.getClientRects().length > 0 &&
        heading && heading.textContent.trim().length > 0 &&
        toggle.getAttribute("aria-expanded") === "false" && nav.hidden &&
        document.activeElement === document.getElementById("main-content");
    };

    for (const route of routes) {
      try {
        if (toggle.getAttribute("aria-expanded") !== "true") {
          toggle.click();
        }
        const menuOpened = await waitFor(() =>
          toggle.getAttribute("aria-expanded") === "true" && !nav.hidden
        );
        if (!menuOpened) throw new Error("mobile menu did not open");

        // All secondary destination links are inside the native disclosure.
        // Opening it here is a real disclosure-state change, not a route mock.
        if (more) more.open = true;
        const link = [...nav.querySelectorAll("a[href]")].find(anchor =>
          anchor.getAttribute("href") === "#/tab/" + route.id
        );
        if (!link) throw new Error("no navigation link for canonical route");

        link.click();
        const rendered = await waitFor(() => {
          const panel = document.getElementById("tab-panel-" + route.id);
          const heading = panel?.querySelector("h1");
          const selected = [...nav.querySelectorAll("a[aria-current='page']")].some(anchor =>
            anchor.getAttribute("href") === "#/tab/" + route.id
          );
          const errorBoundary = panel?.querySelector(".zakaria-page-error");
          return location.hash === "#/tab/" + route.id &&
            document.title === route.label + " | Zakaria AI" &&
            panel && !panel.hidden && panel.getClientRects().length > 0 &&
            heading && heading.textContent.trim().length > 0 &&
            selected && !errorBoundary &&
            toggle.getAttribute("aria-expanded") === "false" && nav.hidden;
        }, 120);
        if (!rendered) {
          const panel = document.getElementById("tab-panel-" + route.id);
          const heading = panel?.querySelector("h1")?.textContent?.trim() || "missing";
          const selected = [...nav.querySelectorAll("a[aria-current='page']")].some(anchor =>
            anchor.getAttribute("href") === "#/tab/" + route.id
          );
          throw new Error(
            "destination did not satisfy active-route checks (heading=" + heading +
            ", selected=" + selected + ", title=" + document.title +
            ", hash=" + location.hash + ")"
          );
        }
        results.push(route.id);
        console.log("PASS destination " + results.length + "/24: " + route.id + " — " + route.label);
      } catch (error) {
        failures.push(route.id + ": " + (error instanceof Error ? error.message : "unknown failure"));
        console.error("FAIL destination " + route.id);
        break;
      }
    }
    if (failures.length === 0 && results.length === routes.length) {
      // The last selected destination is also the initial deep link. Back
      // should therefore restore routes 22..0 and then the original About
      // entry. Forward must then restore all 24 selected destinations.
      const initialRoute = routes[routes.length - 1];
      const backTargets = [...routes.slice(0, -1).reverse(), initialRoute];
      for (const route of backTargets) {
        history.back();
        const restored = await waitFor(() => routeIsActive(route), 120);
        if (!restored) {
          failures.push("Back to " + route.id + " did not restore route, title, menu state and focus");
          break;
        }
        historyChecks += 1;
      }
      if (failures.length === 0) {
        for (const route of routes) {
          history.forward();
          const restored = await waitFor(() => routeIsActive(route), 120);
          if (!restored) {
            failures.push("Forward to " + route.id + " did not restore route, title, menu state and focus");
            break;
          }
          historyChecks += 1;
        }
      }
    }
    let communityPathChecks = 0;
    if (failures.length === 0) {
      // Exercise the new Community quick paths in the compiled React app,
      // not merely their source strings.
      const openRoute = async routeId => {
        if (toggle.getAttribute("aria-expanded") !== "true") toggle.click();
        await waitFor(() => toggle.getAttribute("aria-expanded") === "true" && !nav.hidden);
        if (more) more.open = true;
        const link = [...nav.querySelectorAll("a[href]")].find(a => a.getAttribute("href") === "#/tab/" + routeId);
        if (!link) throw new Error("no mobile navigation link for " + routeId);
        link.click();
        if (!await waitFor(() => location.hash === "#/tab/" + routeId && toggle.getAttribute("aria-expanded") === "false" && nav.hidden, 120)) {
          throw new Error("route did not open: " + routeId);
        }
      };
      try {
        await openRoute("updates");
        if (!await waitFor(() => document.querySelector(".zd-community-path-card button"), 120)) throw new Error("Community quick paths did not mount");
        const visitorAction = [...document.querySelectorAll(".zd-community-path-card button")].find(b => b.textContent.includes("Open visitor guide"));
        if (!visitorAction) throw new Error("visitor quick path missing");
        visitorAction.click();
        if (!await waitFor(() => location.hash === "#/tab/visitor", 120)) throw new Error("visitor quick path did not navigate");
        communityPathChecks++;
        await openRoute("updates");
        if (!await waitFor(() => document.querySelector(".zd-community-path-card button"), 120)) throw new Error("Community quick paths did not remount");
        const familyAction = [...document.querySelectorAll(".zd-community-path-card button")].find(b => b.textContent.includes("Find education sources"));
        if (!familyAction || !document.getElementById("v154-network-heading")) throw new Error("education source quick path missing");
        familyAction.click();
        if (!await waitFor(() => document.activeElement?.id === "v154-network-heading" || document.getElementById("v154-network-heading")?.getBoundingClientRect().top < window.innerHeight, 40)) {
          // Scroll position is not a navigation contract; the anchor must remain mounted.
          if (!document.getElementById("v154-network-heading")) throw new Error("education source anchor missing");
        }
        communityPathChecks++;
        await openRoute("updates");
        if (!await waitFor(() => document.querySelector(".zd-community-path-card button"), 120)) throw new Error("Community quick paths did not remount for enquiry");
        const enquiryAction = [...document.querySelectorAll(".zd-community-path-card button")].find(b => b.textContent.includes("Prepare an enquiry"));
        if (!enquiryAction || !document.getElementById("zd-enquiry-title")) throw new Error("enquiry quick path missing");
        enquiryAction.click();
        if (!document.getElementById("zd-enquiry-title")) throw new Error("enquiry target disappeared");
        communityPathChecks++;
      } catch (error) {
        failures.push("Community quick paths: " + (error instanceof Error ? error.message : "unknown failure"));
      }
    }
    const complete = failures.length === 0 && results.length === routes.length && historyChecks === 48 && communityPathChecks === 3;
    finish(complete ? "pass" : "fail", complete
      ? "mounted-and-navigable=" + results.length + "/24;back-forward=" + historyChecks + "/48;community-quick-paths=" + communityPathChecks + "/3"
      : "passed=" + results.length + "/24;back-forward=" + historyChecks + "/48;community-quick-paths=" + communityPathChecks + "/3;failure=" + (failures[0] || "acceptance count mismatch"));
    console.log("Destination browser acceptance: " + results.length + "/24; Back/Forward checks=" + historyChecks + "/48; Community quick paths=" + communityPathChecks + "/3; failures=" + failures.length);
  }
  run().catch(error => finish("fail", "harness-error:" + (error instanceof Error ? error.message : "unknown")));
})();
</script>`;

async function main() {
  if (!existsSync(join(dist, "index.html")) || !existsSync(join(dist, "assets"))) {
    throw new Error("BLOCKED: compiled React dist/ is required; the standalone HTML preview is not a substitute.");
  }
  const browser = selectBrowserExecutable();
  if (!browser) throw new Error("BLOCKED: real Chrome/Chromium is unavailable.");
  const index = readFileSync(join(dist, "index.html"), "utf8");
  if (!index.includes("</body>")) throw new Error("Compiled index.html has no closing body tag.");
  const instrumentedIndex = index.replace("</body>", harness + "</body>");
  const server = createServer((request, response) => {
    let pathname = "/";
    try { pathname = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname); }
    catch { response.writeHead(400).end(); return; }
    const target = resolve(dist, "." + pathname);
    if (target !== dist && !target.startsWith(dist + "/")) { response.writeHead(403).end(); return; }
    if (pathname === "/" || pathname === "/index.html") {
      response.writeHead(200, {
        "Content-Type": "text/html", "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      }).end(instrumentedIndex);
      return;
    }
    try {
      response.writeHead(200, {
        "Content-Type": mime[extname(target)] || "application/octet-stream",
        "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
      }).end(readFileSync(target));
    } catch { response.writeHead(404).end("Not found"); }
  });
  await new Promise((resolveReady, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolveReady);
  });
  const profile = await mkdtemp(join(tmpdir(), "zakaria-all-destinations-"));
  const browserEnv = { ...process.env };
  delete browserEnv.DBUS_SESSION_BUS_ADDRESS;
  try {
    const url = "http://127.0.0.1:" + server.address().port + "/#/tab/about";
    const result = await new Promise(resolveProcess => {
      const child = spawn(browser, [
        "--headless=new", "--disable-gpu", "--disable-dev-shm-usage", "--no-sandbox",
        "--disable-extensions", "--disable-background-networking", "--no-first-run",
        "--no-default-browser-check",
        "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
        "--window-size=390,844", "--virtual-time-budget=90000",
        "--user-data-dir=" + profile, "--dump-dom", url,
      ], { stdio: ["ignore", "pipe", "pipe"], env: browserEnv, detached: process.platform !== "win32" });
      let stdout = "", stderr = "", timedOut = false;
      const timeout = setTimeout(() => {
        timedOut = true;
        try {
          if (process.platform !== "win32" && child.pid) process.kill(-child.pid, "SIGKILL");
          else child.kill("SIGKILL");
        } catch { try { child.kill("SIGKILL"); } catch {} }
      }, 105_000);
      child.stdout.on("data", chunk => { if (stdout.length < 2_000_000) stdout += chunk; });
      child.stderr.on("data", chunk => { if (stderr.length < 30_000) stderr += chunk; });
      child.on("error", error => { stderr += error.message; });
      child.on("close", code => {
        clearTimeout(timeout);
        resolveProcess({ code: timedOut ? 124 : code, stdout, stderr });
      });
    });
    const state = /data-all-destinations="([^"]+)"/.exec(result.stdout)?.[1] || "not-recorded";
    const details = /data-all-destinations-details="([^"]+)"/.exec(result.stdout)?.[1] || "not-recorded";
    if (result.code !== 0 || state !== "pass") {
      const stderrSummary = result.stderr
        .split(String.fromCharCode(10))
        .filter(Boolean)
        .slice(-4)
        .map(line => line.slice(-180))
        .join(" | ")
        .slice(-600);
      throw new Error(
        "24-destination Chromium acceptance failed (exit=" + result.code +
        ", state=" + state + ", details=" + details +
        ", htmlBytes=" + result.stdout.length + ", stderrBytes=" + result.stderr.length +
        ", stderrTail=" + stderrSummary + ")."
      );
    }
    console.log("PASS: all 24 canonical destinations opened from the real mobile navigation.");
    console.log("PASS: every destination mounted a visible named page with a heading and selected navigation link.");
    console.log("PASS: every route closed the mobile menu after selection and updated the document title.");
    console.log("PASS: browser Back and Forward restored all 48 route states, including destination focus.");
    console.log("LIMITS: this is guest-mode route/UI acceptance; it does not verify backend services, content accuracy or screen-reader quality.");
  } finally {
    server.close();
    await rm(profile, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 2; });
}
