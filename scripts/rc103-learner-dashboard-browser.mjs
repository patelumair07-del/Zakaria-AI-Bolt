/** RC103 read-only learner progress browser acceptance. Synthetic local records only. */
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = new URL(process.env.ZAKARIA_BROWSER_BASE || "http://127.0.0.1:4173");
assert.equal(base.origin, "http://127.0.0.1:4173", "Acceptance is restricted to the local built preview.");
const browser = await chromium.launch({ headless: true, ...(process.env.ZAKARIA_CHROMIUM_PATH ? { executablePath: process.env.ZAKARIA_CHROMIUM_PATH, args: ["--no-sandbox", "--disable-dev-shm-usage"] } : {}) });
let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks += 1; };
const fixtures = {
  zakaria_revision_session_v1_hifz: { version: 1, done: [true, false, true], mins: [15, 30, 45] },
  zakaria_revision_session_v1_alim: { version: 1, done: [true, true, true], mins: [15, 15, 15] },
};
try {
  for (const viewport of [{ width: 320, height: 780 }, { width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    for (const colorScheme of ["light", "dark"]) {
      const context = await browser.newContext({ viewport, colorScheme, reducedMotion: "reduce" });
      try {
        await context.addInitScript(seed => {
          for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, JSON.stringify(value));
        }, fixtures);
        const external = [], errors = [];
        await context.route("**/*", route => {
          const url = new URL(route.request().url());
          if (url.origin === base.origin || ["data:", "blob:"].includes(url.protocol)) return route.continue();
          external.push(url.origin);
          return route.abort();
        });
        const page = await context.newPage();
        page.on("pageerror", error => errors.push(String(error)));
        await page.goto(new URL("/my-progress", base).href, { waitUntil: "networkidle" });
        const dashboard = page.locator(".rc103-learner-dashboard");
        check(await dashboard.getByRole("heading", { name: "My learning progress" }).count() === 1, "Learner dashboard route missing");
        check(await page.title() === "My learning progress | Zakaria AI — Dewsbury", "Learner dashboard document title is not route-specific");
        check((await dashboard.locator(".rc103-overall-progress").innerText()).includes("5 / 6"), "Overall task count incorrect");
        check((await dashboard.locator(".rc103-overall-progress").innerText()).includes("83%"), "Overall percentage incorrect");
        check((await dashboard.locator(".rc103-course-progress-card").filter({ hasText: "Hifz" }).innerText()).includes("2 of 3 personal tasks checked"), "Hifz summary incorrect");
        check((await dashboard.locator(".rc103-course-progress-card").filter({ hasText: "Arabic foundations" }).innerText()).includes("No saved session"), "Missing course state was not explained");
        const before = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])));
        await page.evaluate(() => {
          const key = "zakaria_revision_session_v1_hifz";
          localStorage.setItem(key, JSON.stringify({ version: 1, done: [true, true, true], mins: [15, 30, 45] }));
          window.dispatchEvent(new Event("zakaria-personal-record-updated"));
        });
        check((await dashboard.locator(".rc103-overall-progress").innerText()).includes("6 / 6"), "Dashboard did not refresh after the in-app save event");
        check((await dashboard.locator(".rc103-overall-progress").innerText()).includes("100%"), "Refreshed overall percentage incorrect");
        const after = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])));
        const expectedHifz = JSON.stringify({ version: 1, done: [true, true, true], mins: [15, 30, 45] });
        check(after.zakaria_revision_session_v1_hifz === expectedHifz, "Synthetic same-tab record update did not occur");
        check(Object.keys(after).sort().join("|") === Object.keys(before).sort().join("|"), "Dashboard created or removed local storage keys");
        check((await dashboard.locator(".rc103-dashboard-refresh").innerText()).includes("Progress refreshed"), "Refresh status did not update");
        const otherTab = await context.newPage();
        try {
          await otherTab.goto(new URL("/", base).href, { waitUntil: "domcontentloaded" });
          await otherTab.evaluate(() => localStorage.setItem("zakaria_revision_session_v1_alim", JSON.stringify({ version: 1, done: [false, false, false], mins: [15, 15, 15] })));
          await page.waitForFunction(() => document.querySelector(".rc103-overall-progress")?.textContent?.includes("3 / 6"));
          check((await dashboard.locator(".rc103-overall-progress").innerText()).includes("50%"), "Cross-tab storage event did not refresh overall progress");
        } finally {
          await otherTab.close();
        }
        const afterCrossTab = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])));
        check(afterCrossTab.zakaria_revision_session_v1_hifz === expectedHifz, "Dashboard changed the Hifz record");
        check(afterCrossTab.zakaria_revision_session_v1_alim === JSON.stringify({ version: 1, done: [false, false, false], mins: [15, 15, 15] }), "Cross-tab synthetic record did not persist");
        check(Object.keys(afterCrossTab).sort().join("|") === Object.keys(before).sort().join("|"), "Dashboard changed the local storage key set");
        check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Horizontal overflow at " + viewport.width);
        check(external.length === 0, "Unexpected external request");
        check(errors.length === 0, "Uncaught browser error: " + errors.join("; "));
      } finally {
        await context.close();
      }
    }
  }
  console.log(JSON.stringify({ checks, failures: 0, scope: "local built preview; synthetic local records; 3 viewports; light/dark" }));
} finally {
  await browser.close();
}
