/**
 * Real Chromium acceptance for the compiled Start Here guided-start journey.
 * Covers all 20 role/goal combinations, reset, recommendation navigation and
 * session-only selection state. No sign-in, provider or backend calls.
 *
 * Run after npm run build:
 *   node --experimental-strip-types scripts/smoke-guided-start-browser.mjs
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { guidedStartRecommendations, VISITOR_GOALS, VISITOR_ROLES } from "../src/features/onboarding/guided-start.ts";
import { selectBrowserExecutable } from "./select-browser-executable.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dist = join(root, "dist");
const expected = {};
for (const role of VISITOR_ROLES) {
  for (const goal of VISITOR_GOALS) {
    expected[role.id + ":" + goal.id] = guidedStartRecommendations(role.id, goal.id).recommendations.map(item => ({
      page: item.page, label: item.label,
    }));
  }
}
assert.equal(Object.keys(expected).length, 20, "Expected all five roles and four goals.");

const harness = String.raw`<script>
(() => {
  const expected = __EXPECTED__;
  const waitFor = (predicate, limit = 120) => new Promise(resolve => {
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      let ready = false;
      try { ready = Boolean(predicate()); } catch {}
      if (ready || attempts >= limit) { clearInterval(timer); resolve(ready); }
    }, 50);
  });
  const finish = (state, detail) => {
    document.documentElement.dataset.guidedStart = state;
    document.documentElement.dataset.guidedStartDetails = detail;
  };
  async function run() {
    const ready = await waitFor(() =>
      document.getElementById("zd-guide-title") &&
      document.getElementById("zd-guide-role") &&
      document.getElementById("zd-guide-goal") &&
      document.querySelector(".zd-guide-toggle") &&
      document.getElementById("main-content")
    );
    if (!ready) { finish("fail", "start-here-guide-not-mounted"); return; }
    await new Promise(resolve => setTimeout(resolve, 500));
    const toggle = document.querySelector(".zd-guide-toggle");
    const role = document.getElementById("zd-guide-role");
    const goal = document.getElementById("zd-guide-goal");
    const controls = document.getElementById("zd-guide-controls");
    const failures = [];
    let combinations = 0;
    const originalStorage = JSON.stringify({
      local: Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)]),
      session: Object.keys(sessionStorage).sort().map(key => [key, sessionStorage.getItem(key)])
    });
    toggle.click();
    const disclosureOpened = await waitFor(() =>
      toggle.getAttribute("aria-expanded") === "true" && !controls.hidden
    );
    if (!disclosureOpened) {
      finish("fail", "guided-start-disclosure-did-not-open-after-react-render"); return;
    }
    for (const key of Object.keys(expected)) {
      const [roleId, goalId] = key.split(":");
      role.value = roleId;
      role.dispatchEvent(new Event("change", { bubbles: true }));
      goal.value = goalId;
      goal.dispatchEvent(new Event("change", { bubbles: true }));
      const cardsReady = await waitFor(() => {
        const cards = [...controls.querySelectorAll(".zd-guide-card")];
        const wantedLabels = expected[key].map(item => item.label);
        return cards.length === 3 &&
          cards.every((card, index) => card.querySelector("h4")?.textContent.trim() === wantedLabels[index]) &&
          cards.every(card => card.querySelector("button"));
      });
      if (!cardsReady) { failures.push(key + ": recommendation cards missing"); break; }
      const cards = [...controls.querySelectorAll(".zd-guide-card")];
      const actual = cards.map(card => ({
        label: card.querySelector("h4").textContent.trim(),
        button: card.querySelector("button").textContent.trim()
      }));
      const wanted = expected[key];
      if (new Set(wanted.map(item => item.page)).size !== 3 ||
          wanted.some((item, index) => actual[index].label !== item.label ||
            !actual[index].button.includes("Open " + item.label))) {
        failures.push(key + ": rendered recommendations differ from the shared recommendation rules");
        break;
      }
      if (!controls.textContent.includes("Suggestions stay in this browser session")) {
        failures.push(key + ": session/privacy explanation missing"); break;
      }
      combinations += 1;
    }
    const storageAfterChoices = JSON.stringify({
      local: Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)]),
      session: Object.keys(sessionStorage).sort().map(key => [key, sessionStorage.getItem(key)])
    });
    if (storageAfterChoices !== originalStorage) failures.push("role/goal choices changed browser storage");
    if (failures.length) { finish("fail", "combinations=" + combinations + "/20;" + failures[0]); return; }

    const reset = controls.querySelector(".zd-guide-reset");
    reset.click();
    const resetOk = await waitFor(() => role.value === "new" && goal.value === "learn" &&
      [...controls.querySelectorAll(".zd-guide-card h4")].map(node => node.textContent.trim()).join("|") ===
      expected["new:learn"].map(item => item.label).join("|"));
    if (!resetOk) { finish("fail", "reset-did-not-restore-default-selections"); return; }
    const defaultCards = [...controls.querySelectorAll(".zd-guide-card h4")].map(node => node.textContent.trim());
    const defaultExpected = expected["new:learn"].map(item => item.label);
    if (JSON.stringify(defaultCards) !== JSON.stringify(defaultExpected)) {
      finish("fail", "reset-did-not-restore-default-recommendations"); return;
    }

    const firstButton = controls.querySelector(".zd-guide-card button");
    firstButton.click();
    const navigated = await waitFor(() =>
      location.hash === "#/tab/" + expected["new:learn"][0].page &&
      document.title.length > 0 &&
      document.getElementById("tab-panel-" + expected["new:learn"][0].page) &&
      !document.getElementById("tab-panel-" + expected["new:learn"][0].page).hidden
    );
    if (!navigated) { finish("fail", "first-recommendation-did-not-open-its-canonical-page"); return; }
    finish("pass", "role-goal-combinations=" + combinations + "/20;reset=pass;navigation=pass;storage=unchanged");
  }
  run().catch(error => finish("fail", "harness-error:" + (error instanceof Error ? error.message : "unknown")));
})();
</script>`;
const instrumentedHarness = harness.replace("__EXPECTED__", JSON.stringify(expected));

async function main() {
  if (!existsSync(join(dist, "index.html")) || !existsSync(join(dist, "assets"))) {
    throw new Error("BLOCKED: compiled React dist/ is required before testing Start Here.");
  }
  const browser = selectBrowserExecutable();
  if (!browser) throw new Error("BLOCKED: real Chrome/Chromium is unavailable.");
  const index = readFileSync(join(dist, "index.html"), "utf8");
  if (!index.includes("</body>")) throw new Error("Compiled index.html has no closing body tag.");
  const instrumentedIndex = index.replace("</body>", instrumentedHarness + "</body>");
  const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".png": "image/png", ".webmanifest": "application/manifest+json" };
  const server = createServer((request, response) => {
    let pathname = "/";
    try { pathname = decodeURIComponent(new URL(request.url || "/", "http://127.0.0.1").pathname); }
    catch { response.writeHead(400).end(); return; }
    const target = resolve(dist, "." + pathname);
    if (target !== dist && !target.startsWith(dist + "/")) { response.writeHead(403).end(); return; }
    if (pathname === "/" || pathname === "/index.html") {
      response.writeHead(200, { "Content-Type": "text/html", "Cache-Control": "no-store" }).end(instrumentedIndex);
      return;
    }
    try { response.writeHead(200, { "Content-Type": mime[extname(target)] || "application/octet-stream", "Cache-Control": "no-store" }).end(readFileSync(target)); }
    catch { response.writeHead(404).end("Not found"); }
  });
  await new Promise((resolveReady, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolveReady); });
  const profile = await mkdtemp(join(tmpdir(), "zakaria-guided-start-"));
  const env = { ...process.env };
  delete env.DBUS_SESSION_BUS_ADDRESS;
  try {
    const url = "http://127.0.0.1:" + server.address().port + "/#/tab/start-here";
    const result = await new Promise(resolveProcess => {
      const child = spawn(browser, [
        "--headless=new", "--disable-gpu", "--disable-dev-shm-usage", "--no-sandbox",
        "--disable-extensions", "--disable-background-networking", "--no-first-run",
        "--no-default-browser-check", "--window-size=390,844", "--virtual-time-budget=12000",
        "--user-data-dir=" + profile, "--dump-dom", url,
      ], { stdio: ["ignore", "pipe", "pipe"], env, detached: process.platform !== "win32" });
      let stdout = "", stderr = "", timedOut = false;
      const timeout = setTimeout(() => {
        timedOut = true;
        try { if (process.platform !== "win32" && child.pid) process.kill(-child.pid, "SIGKILL"); else child.kill("SIGKILL"); }
        catch { try { child.kill("SIGKILL"); } catch {} }
      }, 45_000);
      child.stdout.on("data", chunk => { if (stdout.length < 2_000_000) stdout += chunk; });
      child.stderr.on("data", chunk => { if (stderr.length < 20_000) stderr += chunk; });
      child.on("error", error => { stderr += error.message; });
      child.on("close", code => { clearTimeout(timeout); resolveProcess({ code: timedOut ? 124 : code, stdout, stderr }); });
    });
    if (result.code !== 0 || !/data-guided-start="pass"/.test(result.stdout)) {
      const state = /data-guided-start="([^"]+)"/.exec(result.stdout)?.[1] || "not-recorded";
      const detail = /data-guided-start-details="([^"]+)"/.exec(result.stdout)?.[1] || "not-recorded";
      throw new Error("Compiled Start Here browser acceptance failed (exit=" + result.code + ", state=" + state + ", detail=" + detail + ", htmlBytes=" + result.stdout.length + ", stderrBytes=" + result.stderr.length + ").");
    }
    console.log("PASS: real Chromium verified all 20 Start Here role/goal combinations against the shared recommendation rules.");
    console.log("PASS: reset restored the default role, goal and recommendations.");
    console.log("PASS: opening a recommendation navigated to its canonical page.");
    console.log("PASS: changing role and goal selections did not write browser storage.");
    console.log("LIMITS: guest-mode UI acceptance only; no backend, scholar, mosque or AI service was contacted.");
  } finally {
    server.close();
    await rm(profile, { recursive: true, force: true });
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 2; });
}
