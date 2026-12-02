/**
 * Compiled React / real Chromium acceptance for the private Daily Reflection workspace.
 * No provider, backend, login or real clipboard/download side effects.
 * Run after npm run build.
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
  const state = { copied: [], blobs: [], clickedDownloads: [] };
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: async text => { state.copied.push(text); } }
  });
  Object.defineProperty(window, "isSecureContext", { configurable: true, value: true });
  URL.createObjectURL = blob => {
    state.blobs.push(blob);
    return "blob:reflection-test-" + state.blobs.length;
  };
  URL.revokeObjectURL = () => {};
  HTMLAnchorElement.prototype.click = function () {
    state.clickedDownloads.push({ href: this.href, download: this.download });
  };
  const waitFor = (predicate, limit = 160) => new Promise(resolve => {
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      let ready = false;
      try { ready = Boolean(predicate()); } catch {}
      if (ready || attempts >= limit) { clearInterval(timer); resolve(ready); }
    }, 50);
  });
  const finish = (result, detail) => {
    document.documentElement.dataset.reflectionBrowser = result;
    document.documentElement.dataset.reflectionDetails = detail;
  };
  const navigate = async page => {
    history.pushState(null, "", "#/tab/" + page);
    dispatchEvent(new PopStateEvent("popstate"));
    return waitFor(() => location.hash === "#/tab/" + page &&
      document.getElementById("tab-panel-" + page)?.isConnected &&
      document.getElementById("tab-panel-" + page).textContent.length > 0);
  };
  async function run() {
    const ready = await waitFor(() => document.getElementById("v104-reflection-draft") &&
      document.getElementById("v104-reflection-prompt") &&
      document.querySelector(".v104-workspace"));
    if (!ready) { finish("fail", "daily-reflection-not-mounted"); return; }
    const textarea = document.getElementById("v104-reflection-draft");
    const prompt = document.getElementById("v104-reflection-prompt");
    const status = document.querySelector(".v104-workspace [role=status]");
    const buttons = [...document.querySelectorAll(".v104-workspace button")];
    const copy = buttons.find(button => button.textContent.trim() === "Copy by choice");
    const download = buttons.find(button => button.textContent.trim() === "Download .txt");
    const clear = buttons.find(button => button.textContent.trim() === "Clear reflection");
    if (!copy || !download || !clear) { finish("fail", "reflection-actions-missing"); return; }
    const note = "A private reflection note — الحمد لله";
    // Other app features may legitimately touch browser storage while the
    // route changes. Audit reflection-specific keys and the unique draft text,
    // rather than failing on unrelated auth/notebook/browser state.
    const reflectionStorage = () => {
      const entries = [localStorage, sessionStorage].flatMap(storage =>
        Object.keys(storage).sort().map(key => [key, storage.getItem(key)])
      );
      return JSON.stringify(entries.filter(([key, value]) =>
        /reflection|daily-deen|v104/i.test(key) || String(value ?? "").includes(note)
      ));
    };
    const storageBefore = reflectionStorage();
    if (state.copied.length || state.blobs.length || state.clickedDownloads.length) {
      finish("fail", "unexpected-automatic-export-on-mount"); return;
    }
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(textarea, note);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    if (!await waitFor(() => textarea.value === note && status.textContent.includes(note.length + "/2000"))) {
      finish("fail", "typing-or-character-count-failed"); return;
    }
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(prompt, "1");
    prompt.dispatchEvent(new Event("change", { bubbles: true }));
    if (!await waitFor(() => prompt.value === "1" && textarea.value === note)) {
      finish("fail", "prompt-change-did-not-retain-draft"); return;
    }
    if (state.copied.length || state.blobs.length || state.clickedDownloads.length) {
      finish("fail", "typing-or-prompt-change-triggered-export"); return;
    }
    if (!await navigate("explore") || !await navigate("daily-deen")) {
      finish("fail", "in-app-navigation-failed"); return;
    }
    const textareaAfterReturn = document.getElementById("v104-reflection-draft");
    const promptAfterReturn = document.getElementById("v104-reflection-prompt");
    if (!await waitFor(() => textareaAfterReturn?.value === note && promptAfterReturn?.value === "1")) {
      finish("fail", "draft-did-not-survive-in-app-navigation"); return;
    }
    const actionButtons = [...document.querySelectorAll(".v104-workspace button")];
    const copyAgain = actionButtons.find(button => button.textContent.trim() === "Copy by choice");
    const downloadAgain = actionButtons.find(button => button.textContent.trim() === "Download .txt");
    const clearAgain = actionButtons.find(button => button.textContent.trim() === "Clear reflection");
    copyAgain.click();
    if (!await waitFor(() => state.copied.length === 1 && state.copied[0].includes(note))) {
      finish("fail", "explicit-copy-did-not-write-expected-text"); return;
    }
    if (!document.querySelector(".v104-workspace [role=status]").textContent.includes("Copied by your choice")) {
      finish("fail", "copy-confirmation-missing"); return;
    }
    downloadAgain.click();
    if (!await waitFor(() => state.blobs.length === 1 && state.clickedDownloads.length === 1)) {
      finish("fail", "explicit-download-did-not-create-file"); return;
    }
    const blob = state.blobs[0];
    const file = state.clickedDownloads[0];
    const downloadedText = await blob.text();
    if (!blob.type.startsWith("text/plain") || !downloadedText.includes(note) ||
        !file.download.startsWith("zakaria-private-reflection-") || !file.download.endsWith(".txt") ||
        !file.href.startsWith("blob:reflection-test-")) {
      finish("fail", "download-format-content-or-filename-invalid"); return;
    }
    if (!document.querySelector(".v104-workspace [role=status]").textContent.includes("NOT encrypted")) {
      finish("fail", "unencrypted-export-warning-missing"); return;
    }
    clearAgain.click();
    if (!await waitFor(() => textareaAfterReturn.value === "" && promptAfterReturn.value === "0" &&
      document.querySelector(".v104-workspace [role=status]").textContent.includes("Reflection cleared from this session"))) {
      finish("fail", "clear-did-not-empty-draft"); return;
    }
    const storageAfter = reflectionStorage();
    if (storageAfter !== storageBefore || storageAfter !== "[]") { finish("fail", "reflection-draft-or-prompt-persisted"); return; }
    if (state.copied.length !== 1 || state.blobs.length !== 1 || state.clickedDownloads.length !== 1) {
      finish("fail", "export-actions-were-not-strictly-user-initiated"); return;
    }
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(textareaAfterReturn, "pagehide draft");
    textareaAfterReturn.dispatchEvent(new Event("input", { bubbles: true }));
    if (!await waitFor(() => textareaAfterReturn.value === "pagehide draft")) {
      finish("fail", "could-not-prepare-pagehide-lifecycle-check"); return;
    }
    dispatchEvent(new Event("pagehide"));
    if (!await waitFor(() => textareaAfterReturn.value === "")) {
      finish("fail", "pagehide-did-not-clear-private-reflection"); return;
    }
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(textareaAfterReturn, "bfcache draft");
    textareaAfterReturn.dispatchEvent(new Event("input", { bubbles: true }));
    if (!await waitFor(() => textareaAfterReturn.value === "bfcache draft")) {
      finish("fail", "could-not-prepare-pageshow-lifecycle-check"); return;
    }
    dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    if (!await waitFor(() => textareaAfterReturn.value === "")) {
      finish("fail", "persisted-pageshow-did-not-clear-private-reflection"); return;
    }
    finish("pass", "typing=pass;prompt-retention=pass;navigation-retention=pass;copy=pass;download=pass;clear=pass;pagehide-clear=pass;bfcache-restore-clear=pass;reflection-storage=unchanged");
  }
  run().catch(error => finish("fail", "harness-error:" + (error instanceof Error ? error.message : "unknown")));
  window.__reflectionTestState = state;
})();
</script>`;
async function main() {
  if (!existsSync(join(dist, "index.html")) || !existsSync(join(dist, "assets"))) {
    throw new Error("BLOCKED: compiled React dist/ is required.");
  }
  const browser = selectBrowserExecutable();
  if (!browser) throw new Error("BLOCKED: real Chrome/Chromium is unavailable.");
  const index = readFileSync(join(dist, "index.html"), "utf8");
  if (!index.includes("</body>")) throw new Error("Compiled index.html has no closing body tag.");
  const instrumentedIndex = index.replace("</body>", harness + "</body>");
  const mime = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".svg":"image/svg+xml", ".json":"application/json", ".png":"image/png", ".webmanifest":"application/manifest+json" };
  const server = createServer((request, response) => {
    let pathname = "/";
    try { pathname = decodeURIComponent(new URL(request.url || "/", "http://127.0.0.1").pathname); }
    catch { response.writeHead(400).end(); return; }
    const target = resolve(dist, "." + pathname);
    if (target !== dist && !target.startsWith(dist + "/")) { response.writeHead(403).end(); return; }
    if (pathname === "/" || pathname === "/index.html") {
      response.writeHead(200, { "Content-Type":"text/html", "Cache-Control":"no-store" }).end(instrumentedIndex); return;
    }
    try { response.writeHead(200, { "Content-Type":mime[extname(target)] || "application/octet-stream", "Cache-Control":"no-store" }).end(readFileSync(target)); }
    catch { response.writeHead(404).end("Not found"); }
  });
  await new Promise((resolveReady, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolveReady); });
  const profile = await mkdtemp(join(tmpdir(), "zakaria-reflection-"));
  const env = { ...process.env }; delete env.DBUS_SESSION_BUS_ADDRESS;
  try {
    const url = "http://127.0.0.1:" + server.address().port + "/#/tab/daily-deen";
    const result = await new Promise(resolveProcess => {
      const child = spawn(browser, ["--headless=new","--disable-gpu","--disable-dev-shm-usage","--no-sandbox",
        "--disable-extensions","--disable-background-networking","--no-first-run","--no-default-browser-check",
        "--window-size=390,844","--virtual-time-budget=16000","--user-data-dir="+profile,"--dump-dom",url],
        { stdio:["ignore","pipe","pipe"], env, detached:process.platform!=="win32" });
      let stdout="", stderr="", timedOut=false;
      const timeout=setTimeout(()=>{timedOut=true;try{if(process.platform!=="win32"&&child.pid)process.kill(-child.pid,"SIGKILL");else child.kill("SIGKILL");}catch{try{child.kill("SIGKILL");}catch{}}},45000);
      child.stdout.on("data",chunk=>{if(stdout.length<2_000_000)stdout+=chunk;});
      child.stderr.on("data",chunk=>{if(stderr.length<20_000)stderr+=chunk;});
      child.on("error",error=>{stderr+=error.message;});
      child.on("close",code=>{clearTimeout(timeout);resolveProcess({code:timedOut?124:code,stdout,stderr});});
    });
    if(result.code!==0||!/data-reflection-browser="pass"/.test(result.stdout)){
      const state=/data-reflection-browser="([^"]+)"/.exec(result.stdout)?.[1]||"not-recorded";
      const detail=/data-reflection-details="([^"]+)"/.exec(result.stdout)?.[1]||"not-recorded";
      throw new Error("Daily Reflection Chromium acceptance failed (exit="+result.code+", state="+state+", detail="+detail+", htmlBytes="+result.stdout.length+", stderrBytes="+result.stderr.length+").");
    }
    console.log("PASS: compiled React Daily Reflection typing, 2,000-character counter and prompt retention.");
    console.log("PASS: draft and prompt survive in-app navigation without browser storage.");
    console.log("PASS: copy and plain-text export occur only after explicit button actions.");
    console.log("PASS: export content, filename, MIME type and unencrypted warning verified; clear, pagehide and persisted pageshow clear the draft.");
    console.log("LIMITS: guest-mode browser acceptance; clipboard/download APIs are safely instrumented; no backend/provider contacted.");
  } finally { server.close(); await rm(profile,{recursive:true,force:true}); }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) main().catch(error=>{console.error(error.message);process.exitCode=2;});
