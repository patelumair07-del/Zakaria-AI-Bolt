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
          for (const [key, value] of Object.entries(seed)) if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(value));
          window.__rc103SeedSnapshot = Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)]));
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
        check(await dashboard.locator(".rc103-overall-progress").getAttribute("aria-live") === "polite", "Overall progress updates are not announced politely to assistive technology");
        await page.waitForFunction(() => document.title === "My learning progress | Zakaria AI — Dewsbury");
        check(await page.title() === "My learning progress | Zakaria AI — Dewsbury", "Learner dashboard document title is not route-specific");
        check(await page.evaluate(() => JSON.stringify(window.__rc103SeedSnapshot) === JSON.stringify(Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])))), "Initial dashboard render changed local storage before any learner action");
        const planner = dashboard.locator(".rc103-progress-planner");
        check(await planner.getByRole("heading", { name: "Turn your course plans into a week" }).count() === 1, "Weekly planner hand-off is missing");
        check(await planner.getByRole("link", { name: "Build a seven-day revision plan" }).getAttribute("href") === "/revision", "Weekly planner hand-off points to the wrong route");
        check((await planner.innerText()).includes("planning never marks tasks complete"), "Weekly planner boundary is not explained");
        check((await dashboard.locator(".rc103-overall-progress").innerText()).includes("5 / 6"), "Overall task count incorrect");
        check((await dashboard.locator(".rc103-overall-progress").innerText()).includes("83%"), "Overall percentage incorrect");
        check((await dashboard.locator(".rc103-course-progress-card").filter({ hasText: "Hifz" }).innerText()).includes("2 of 3 personal tasks checked"), "Hifz summary incorrect");
        check((await dashboard.locator(".rc103-course-progress-card").filter({ hasText: "Hifz" }).innerText()).includes("Next suggested step: Sabqi — recent revision"), "Hifz next-step guidance did not identify the first unchecked task");
        check((await dashboard.locator(".rc103-course-progress-card").filter({ hasText: "Alimiyyah" }).innerText()).includes("All listed planning tasks are checked"), "Fully checked course did not receive a neutral review suggestion");
        check((await dashboard.locator(".rc103-course-progress-card").filter({ hasText: "Arabic foundations" }).innerText()).includes("Start Arabic foundations study plan"), "Course without a saved session did not offer a clear starting action");
        check((await dashboard.locator(".rc103-course-progress-card").filter({ hasText: "Arabic foundations" }).innerText()).includes("No saved session"), "Missing course state was not explained");
        const before = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])));
        const editor = await context.newPage();
        await editor.goto(new URL("/learning-goals?course=hifz", base).href, { waitUntil: "networkidle" });
        await editor.waitForFunction(() => document.title === "Hifz study plan | Zakaria AI — Dewsbury");
        check(await editor.title() === "Hifz study plan | Zakaria AI — Dewsbury", "Selected course did not receive a descriptive browser-tab title");
        await editor.getByLabel("Sabqi — recent revision").check();
        await editor.getByRole("button", { name: "Save session" }).click();
        check(await editor.getByText(/Saved on this browser origin/).count() === 1, "Course editor did not confirm its explicit save");
        await page.waitForFunction(() => document.querySelector(".rc103-overall-progress")?.textContent?.includes("6 / 6"));
        check((await dashboard.locator(".rc103-overall-progress").innerText()).includes("100%"), "Dashboard did not refresh after an actual course save in another tab");
        const after = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])));
        const expectedHifz = JSON.stringify({ version: 1, done: [true, true, true], mins: [15, 30, 45] });
        check(after.zakaria_revision_session_v1_hifz === expectedHifz, "Course editor did not persist the explicitly saved Hifz change");
        check(Object.keys(after).sort().join("|") === Object.keys(before).sort().join("|"), "Dashboard created or removed local storage keys");
        check((await dashboard.locator(".rc103-dashboard-refresh").innerText()).includes("Progress refreshed"), "Refresh status did not update");
        await editor.close();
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
        const corruptTab = await context.newPage();
        await corruptTab.goto(new URL("/", base).href, { waitUntil: "domcontentloaded" });
        await corruptTab.evaluate(() => localStorage.setItem("zakaria_revision_session_v1_hifz", "{malformed synthetic record"));
        await page.waitForFunction(() => document.querySelector(".rc103-course-progress-card")?.textContent?.includes("Saved record cannot be read"));
        await corruptTab.close();
        check((await dashboard.locator(".rc103-course-progress-card").filter({ hasText: "Hifz" }).innerText()).includes("Saved record cannot be read"), "Malformed saved data was presented as valid progress");
        check(await dashboard.locator(".rc103-course-progress-card").filter({ hasText: "Hifz" }).getByRole("link", { name: "Open Hifz study plan" }).count() === 1, "Malformed saved data did not receive a non-destructive open action");
        check((await dashboard.locator(".rc103-overall-progress").innerText()).includes("0 / 3"), "Unavailable course data was incorrectly included in overall progress");
        const afterMalformed = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])));
        check(afterMalformed.zakaria_revision_session_v1_hifz === "{malformed synthetic record", "Dashboard overwrote malformed saved data");
        check(Object.keys(afterMalformed).sort().join("|") === Object.keys(before).sort().join("|"), "Malformed-data handling changed the local storage key set");
        const plannerTab = await context.newPage();
        plannerTab.on("pageerror", error => errors.push(String(error)));
        await plannerTab.goto(new URL("/my-progress", base).href, { waitUntil: "networkidle" });
        await plannerTab.getByRole("link", { name: "Build a seven-day revision plan" }).click();
        await plannerTab.waitForURL("**/revision");
        await plannerTab.waitForFunction(() => document.title === "Revision planner & practice | Zakaria AI — Dewsbury");
        check(await plannerTab.title() === "Revision planner & practice | Zakaria AI — Dewsbury", "Weekly planner action did not open the existing revision planner");
        const afterPlanner = await plannerTab.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])));
        check(JSON.stringify(afterPlanner) === JSON.stringify(afterMalformed), "Opening the weekly planner changed existing personal records");
        await plannerTab.close();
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
