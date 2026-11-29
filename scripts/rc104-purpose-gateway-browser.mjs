/** RC104 purpose-gateway acceptance. Local built preview and synthetic browser state only. */
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = new URL(process.env.ZAKARIA_BROWSER_BASE || "http://127.0.0.1:4173");
assert.equal(base.origin, "http://127.0.0.1:4173", "Acceptance is restricted to the local built preview.");
const browser = await chromium.launch({ headless: true, ...(process.env.ZAKARIA_CHROMIUM_PATH ? { executablePath: process.env.ZAKARIA_CHROMIUM_PATH, args: ["--no-sandbox", "--disable-dev-shm-usage"] } : {}) });
let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks += 1; };
const failures = [];
try {
  for (const viewport of [{ width: 320, height: 780 }, { width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    for (const colorScheme of ["light", "dark"]) {
      const context = await browser.newContext({ viewport, colorScheme, reducedMotion: "reduce" });
      try {
        const external = [], errors = [];
        await context.route("**/*", route => {
          const url = new URL(route.request().url());
          if (url.origin === base.origin || ["data:", "blob:"].includes(url.protocol)) return route.continue();
          external.push(url.origin);
          return route.abort();
        });
        const page = await context.newPage();
        page.on("pageerror", error => errors.push(String(error)));
        await page.goto(base.href, { waitUntil: "networkidle" });
        await page.waitForSelector(".rc104-purpose-gateway");
        check(await page.title() === "Zakaria AI — Dewsbury", "Home title changed unexpectedly");
        check(await page.locator(".rc104-purpose-card").count() === 2, "The two primary purposes are not presented as exactly two cards");
        check(await page.locator(".rc32-shortcuts").count() === 0, "The old duplicate preview-information block is still cluttering the home page");
        check(await page.getByRole("heading", { name: "Learn, understand and build your knowledge" }).count() === 1, "General Islamic learning pillar is missing");
        check(await page.getByRole("heading", { name: "Find the right community information" }).count() === 1, "Zakaria community information pillar is missing");
        const community = page.locator(".rc104-community-card");
        check((await community.innerText()).includes("Rida Boys and Rida Girls"), "Community education route is not represented");
        check((await community.innerText()).includes("no authorised live timetable"), "Community card does not explain the live-information boundary");
        const homeExtras = page.locator(".rc104-home-extras");
        check(await homeExtras.count() === 1, "Secondary home content is not grouped behind one disclosure");
        check(await homeExtras.evaluate(element => !element.open), "Secondary home content should start collapsed");
        await homeExtras.locator("summary").click();
        check(await homeExtras.evaluate(element => element.open), "Secondary home content disclosure did not open");
        check(await page.locator(".pathways-grid .pathway-card").count() === 5, "The original five pathway cards were not preserved");
        const firstPathway = page.locator(".pathways-grid .pathway-card").first();
        await firstPathway.click();
        check(await firstPathway.getAttribute("aria-expanded") === "true", "A pathway card did not expand");
        check(await page.locator(".pathway-panel").count() === 1, "Pathway example panel did not appear");
        await page.getByRole("button", { name: "Close panel" }).click();
        check(await page.locator(".pathway-panel").count() === 0, "Pathway panel did not close");
        const more = page.locator(".rc104-more-tools");
        check(await more.locator("nav a").count() >= 15, "Secondary tool directory is incomplete");
        check(await more.locator('a[href="/today"]').count() === 1, "Today overview is no longer discoverable");
        check(await more.locator('a[href="/about"]').count() === 1, "About section is no longer discoverable");
        check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Home has horizontal overflow at " + viewport.width + "px");
        check(external.length === 0, "Home made unexpected external requests: " + external.join(", "));
        check(errors.length === 0, "Uncaught browser errors: " + errors.join("; "));
        await page.getByRole("link", { name: "Browse community sources" }).click();
        await page.waitForURL("**/updates");
        check(await page.getByRole("heading", { name: "Community and education directory" }).count() === 1, "Community sources CTA did not reach the directory");
        await page.getByRole("link", { name: "Zakaria AI — Home" }).click();
        await page.waitForURL(base.href);
        check(await page.locator(".rc104-purpose-gateway").count() === 1, "Home navigation did not return to the purpose gateway");
        check(await page.locator(".rc104-home-extras").evaluate(element => !element.open), "Returning home should restore the uncluttered collapsed layout");
        await page.goto(new URL("/ask", base).href, { waitUntil: "networkidle" });
        check(await page.locator(".chat-section").count() === 1, "Ask route did not present its dedicated chat section");
        check(await page.locator(".pathways-section").count() === 0, "Ask route still stacks the pathways section");
        check((await page.locator(".rc32-preview-note").innerText()).includes("not a certified replacement"), "Ask route lost its preview boundary");
        await page.goto(new URL("/explore", base).href, { waitUntil: "networkidle" });
        check(await page.locator(".pathways-section").count() === 1, "Explore route did not present its dedicated pathways section");
        check(await page.locator(".chat-section").count() === 0, "Explore route still stacks the chat section");
        check((await page.locator(".rc32-preview-note").innerText()).includes("not a certified replacement"), "Explore route lost its preview boundary");
        await page.goto(new URL("/about", base).href, { waitUntil: "networkidle" });
        check(await page.locator("#about").count() === 1, "About route did not present its dedicated project information section");
        check(await page.locator(".chat-section, .pathways-section").count() === 0, "About route still stacks unrelated home sections");
        check((await page.locator(".rc32-preview-note").innerText()).includes("not a certified replacement"), "About route lost its preview boundary");
      } catch (error) {
        failures.push({ viewport: viewport.width, colorScheme, error: String(error) });
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
assert.deepEqual(failures, [], "RC104 browser acceptance failed");
process.stdout.write("RC104 purpose gateway: " + checks + " checks passed across 3 viewports × 2 themes.\n");
