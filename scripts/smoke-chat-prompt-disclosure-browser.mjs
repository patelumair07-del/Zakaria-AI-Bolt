/**
 * Exercise the actual compiled React chat starter disclosure in headless Chromium.
 * The injected harness only clicks the native disclosure; it never submits a prompt
 * or calls a provider. This is a browser interaction check, not a live AI test.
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
  let attempts = 0;
  const timer = setInterval(() => {
    attempts += 1;
    const details = document.querySelector(".chat-more-examples");
    if (!details) {
      if (attempts >= 70) {
        document.documentElement.dataset.chatPromptDisclosure = "missing";
        clearInterval(timer);
      }
      return;
    }
    clearInterval(timer);
    const summary = details.querySelector("summary");
    const visible = document.querySelectorAll(".chat-examples:not(.chat-examples-expanded) > .chat-example-chip");
    const hidden = details.querySelectorAll(".chat-example-chip");
    const storageSnapshot = () => JSON.stringify(Object.fromEntries(["localStorage", "sessionStorage"].map(name =>
      [name, Object.fromEntries(Object.keys(window[name]).sort().map(key => [key, window[name].getItem(key)]))]
    )));
    const beforeStorage = storageSnapshot();
    const startsClosed = !details.open;
    const countsCorrect = visible.length === 4 && hidden.length === 8;
    if (summary) summary.click();
    const opens = details.open && [...hidden].every(button => button.getClientRects().length > 0);
    if (summary) summary.click();
    const closes = !details.open;
    const settings = document.querySelector(".v151-chat-settings");
    if (settings) settings.open = true;
    const audience = document.querySelector("#v169-chat-audience");
    const audienceDisclosure = document.querySelector(".v169-audience-choice p")?.textContent || "";
    const audienceReady = Boolean(audience && audience.value === "general" && audienceDisclosure.includes("exact age is never sent"));
    let audienceSelectable = false;
    if (audience) {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(audience, "kids");
      audience.dispatchEvent(new Event("change", { bubbles: true }));
      audienceSelectable = audience.value === "kids" && audience.selectedOptions[0]?.textContent.includes("adult-supported");
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(audience, "general");
      audience.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const storageUnchanged = storageSnapshot() === beforeStorage;
    const noPromptSent = document.querySelectorAll(".chat-messages .msg").length === 0;
    document.documentElement.dataset.chatPromptDisclosureDetails =
      "summary=" + Boolean(summary) +
      ";startsClosed=" + startsClosed +
      ";visible=" + visible.length +
      ";hidden=" + hidden.length +
      ";opens=" + opens +
      ";closes=" + closes +
      ";audienceReady=" + audienceReady +
      ";audienceSelectable=" + audienceSelectable +
      ";storageUnchanged=" + storageUnchanged +
      ";noPromptSent=" + noPromptSent;
    document.documentElement.dataset.chatPromptDisclosure =
      startsClosed && countsCorrect && opens && closes && audienceReady && audienceSelectable && storageUnchanged && noPromptSent ? "pass" : "fail";
  }, 100);
})();
</script>`;

async function main() {
  if (!existsSync(join(dist, "index.html")) || !existsSync(join(dist, "assets"))) {
    throw new Error("BLOCKED: compiled React dist/ is required before testing the chat disclosure.");
  }
  const browser = selectBrowserExecutable();
  if (!browser) throw new Error("BLOCKED: real Chrome/Chromium is unavailable.");
  const index = readFileSync(join(dist, "index.html"), "utf8");
  if (!index.includes("</body>")) throw new Error("Compiled index.html has no closing body tag for the isolated test harness.");
  const instrumentedIndex = index.replace("</body>", harness + "</body>");
  const server = createServer((request, response) => {
    let pathname = "/";
    try { pathname = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname); }
    catch { response.writeHead(400).end(); return; }
    const target = resolve(dist, "." + pathname);
    if (target !== dist && !target.startsWith(dist + "/")) { response.writeHead(403).end(); return; }
    if (pathname === "/" || pathname === "/index.html") {
      response.writeHead(200, { "Content-Type": "text/html", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }).end(instrumentedIndex);
      return;
    }
    try {
      response.writeHead(200, { "Content-Type": mime[extname(target)] || "application/octet-stream", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }).end(readFileSync(target));
    } catch { response.writeHead(404).end("Not found"); }
  });
  await new Promise((resolveReady, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolveReady);
  });
  const profile = await mkdtemp(join(tmpdir(), "zakaria-chat-disclosure-"));
  const env = { ...process.env };
  delete env.DBUS_SESSION_BUS_ADDRESS;
  try {
    const url = `http://127.0.0.1:${server.address().port}/#/tab/chat`;
    const result = await new Promise(resolveProcess => {
      const child = spawn(browser, [
        "--headless=new", "--disable-gpu", "--disable-dev-shm-usage", "--no-sandbox",
        "--disable-extensions", "--disable-background-networking", "--no-first-run",
        "--no-default-browser-check", "--window-size=390,844", "--virtual-time-budget=8000",
        `--user-data-dir=${profile}`, "--dump-dom", url,
      ], { stdio: ["ignore", "pipe", "pipe"], env, detached: process.platform !== "win32" });
      let stdout = "", stderr = "", timedOut = false;
      const timeout = setTimeout(() => {
        timedOut = true;
        try { if (process.platform !== "win32" && child.pid) process.kill(-child.pid, "SIGKILL"); else child.kill("SIGKILL"); }
        catch { try { child.kill("SIGKILL"); } catch {} }
      }, 35_000);
      child.stdout.on("data", chunk => { if (stdout.length < 2_000_000) stdout += chunk; });
      child.stderr.on("data", chunk => { if (stderr.length < 20_000) stderr += chunk; });
      child.on("error", error => { stderr += error.message; });
      child.on("close", code => { clearTimeout(timeout); resolveProcess({ code: timedOut ? 124 : code, stdout, stderr }); });
    });
    if (result.code !== 0 || !/data-chat-prompt-disclosure="pass"/.test(result.stdout)) {
      const state = /data-chat-prompt-disclosure="([^"]+)"/.exec(result.stdout)?.[1] || "not-recorded";
      const details = /data-chat-prompt-disclosure-details="([^"]+)"/.exec(result.stdout)?.[1] || "not-recorded";
      throw new Error(`Compiled chat prompt disclosure browser interaction failed (exit=${result.code}, state=${state}, checks=${details}, htmlBytes=${result.stdout.length}, stderrBytes=${result.stderr.length}).`);
    }
    console.log("PASS: compiled React chat starts with four visible prompts and eight collapsed prompts.");
    console.log("PASS: real Chromium opened the disclosure, rendered all eight prompts, then closed it again.");
    console.log("PASS: no chat message was submitted and no AI provider was contacted.");
  } finally {
    server.close();
    await rm(profile, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 2; });
}
