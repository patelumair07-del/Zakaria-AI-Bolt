/**
 * Real Chromium acceptance for the compiled Qur'an reference explorer.
 * Validates numeric bounds, accessible error associations and safe source links.
 * No external source is opened and no backend/provider is contacted.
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
  const waitFor = (predicate, limit = 180) => new Promise(resolve => {
    let count = 0;
    const timer = setInterval(() => {
      count++;
      let ready = false;
      try { ready = Boolean(predicate()); } catch {}
      if (ready || count >= limit) { clearInterval(timer); resolve(ready); }
    }, 50);
  });
  const finish = (state, detail) => {
    document.documentElement.dataset.quranReferenceBrowser = state;
    document.documentElement.dataset.quranReferenceDetails = detail;
  };
  async function run() {
    const ready = await waitFor(() => document.getElementById("quran-tool-heading") &&
      document.querySelector(".reference-form") && document.getElementById("quran-reference-result"));
    if (!ready) return finish("fail", "quran-reference-page-not-mounted");
    const form = document.querySelector(".reference-form");
    const inputs = [...form.querySelectorAll("input")];
    const result = document.getElementById("quran-reference-result");
    const submit = form.querySelector('button[type="submit"]');
    if (inputs.length !== 2 || !submit || result.getAttribute("role") !== "status" ||
        result.getAttribute("aria-live") !== "polite") return finish("fail", "form-or-live-region-contract-missing");
    const [surah, ayah] = inputs;
    if (surah.getAttribute("aria-describedby") !== result.id ||
        ayah.getAttribute("aria-describedby") !== result.id) return finish("fail", "input-error-description-not-associated");
    if (surah.getAttribute("aria-invalid") !== "false" || ayah.getAttribute("aria-invalid") !== "false") {
      return finish("fail", "initial-reference-state-incorrect");
    }
    const enter = async (s, a) => {
      surah.value = s; surah.dispatchEvent(new Event("input", {bubbles:true}));
      surah.dispatchEvent(new Event("change", {bubbles:true}));
      ayah.value = a; ayah.dispatchEvent(new Event("input", {bubbles:true}));
      ayah.dispatchEvent(new Event("change", {bubbles:true}));
      submit.click();
      await new Promise(resolve => setTimeout(resolve, 150));
    };
    await enter("2", "255");
    const validLink = result.querySelector('a[href="https://quran.com/2/255"]');
    if (!validLink || !result.textContent.includes("within the recorded bounds")) {
      return finish("fail", "valid-reference-did-not-create-expected-source-link");
    }
    if (surah.getAttribute("aria-invalid") !== "false" || ayah.getAttribute("aria-invalid") !== "false") {
      return finish("fail", "valid-reference-marked-invalid");
    }
    await enter("1", "8");
    if (!result.textContent.includes("outside the known surah or ayah range") ||
        surah.getAttribute("aria-invalid") !== "true" || ayah.getAttribute("aria-invalid") !== "true") {
      return finish("fail", "out-of-range-ayah-not-announced-as-invalid");
    }
    if (result.querySelector("a[href^='https://quran.com/']")) {
      return finish("fail", "invalid-reference-exposed-source-link");
    }
    await enter("115", "1");
    if (!result.textContent.includes("outside the known surah or ayah range")) {
      return finish("fail", "out-of-range-surah-not-rejected");
    }
    await enter("abc", "1");
    if (!result.textContent.includes("Enter a numeric surah and ayah")) {
      return finish("fail", "non-numeric-reference-not-rejected");
    }
    if (surah.getAttribute("aria-invalid") !== "true" || ayah.getAttribute("aria-invalid") !== "true") {
      return finish("fail", "non-numeric-input-invalid-state-not-exposed");
    }
    surah.value = "2"; surah.dispatchEvent(new Event("input", {bubbles:true}));
    surah.dispatchEvent(new Event("change", {bubbles:true}));
    if (surah.getAttribute("aria-invalid") !== "false" || ayah.getAttribute("aria-invalid") !== "false") {
      return finish("fail", "editing-input-did-not-clear-stale-invalid-state");
    }
    finish("pass", "compiled-react=pass;valid-reference=pass;invalid-ayah=pass;invalid-surah=pass;non-numeric=pass;aria-description=pass;live-validation=pass;invalid-link-suppression=pass");
  }
  run().catch(error => finish("fail", "harness-error:" + (error instanceof Error ? error.message : "unknown")));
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
      response.writeHead(200, {"Content-Type":"text/html","Cache-Control":"no-store"}).end(instrumented); return;
    }
    try { response.writeHead(200, {"Content-Type":mime[extname(target)] || "application/octet-stream","Cache-Control":"no-store"}).end(readFileSync(target)); }
    catch { response.writeHead(404).end("Not found"); }
  });
  await new Promise((ready, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", ready); });
  const profile = await mkdtemp(join(tmpdir(), "zakaria-quran-reference-"));
  const env = {...process.env}; delete env.DBUS_SESSION_BUS_ADDRESS;
  try {
    const url = "http://127.0.0.1:" + server.address().port + "/#/tab/quran-references";
    const result = await new Promise(resolveProcess => {
      const child = spawn(browser, ["--headless=new","--disable-gpu","--disable-dev-shm-usage","--no-sandbox",
        "--disable-extensions","--disable-background-networking","--no-first-run","--no-default-browser-check",
        "--window-size=390,844","--virtual-time-budget=18000","--user-data-dir="+profile,"--dump-dom",url],
        {stdio:["ignore","pipe","pipe"],env,detached:process.platform!=="win32"});
      let stdout="",stderr="",timedOut=false;
      const timeout=setTimeout(()=>{timedOut=true;try{if(process.platform!=="win32"&&child.pid)process.kill(-child.pid,"SIGKILL");else child.kill("SIGKILL");}catch{try{child.kill("SIGKILL");}catch{}}},45000);
      child.stdout.on("data",chunk=>{if(stdout.length<2_000_000)stdout+=chunk;});
      child.stderr.on("data",chunk=>{if(stderr.length<20000)stderr+=chunk;});
      child.on("error",error=>{stderr+=error.message;});
      child.on("close",code=>{clearTimeout(timeout);resolveProcess({code:timedOut?124:code,stdout,stderr});});
    });
    if (result.code!==0 || !/data-quran-reference-browser="pass"/.test(result.stdout)) {
      const state=/data-quran-reference-browser="([^"]+)"/.exec(result.stdout)?.[1]||"not-recorded";
      const detail=/data-quran-reference-details="([^"]+)"/.exec(result.stdout)?.[1]||"not-recorded";
      throw new Error("Qur'an reference Chromium acceptance failed (exit="+result.code+", state="+state+", detail="+detail+", htmlBytes="+result.stdout.length+", stderrBytes="+result.stderr.length+").");
    }
    console.log("PASS: compiled React Qur'an reference form accepts valid bounds and rejects invalid/non-numeric inputs.");
    console.log("PASS: invalid state is associated with both fields; invalid references never expose a Quran.com link.");
    console.log("LIMITS: isolated guest browser; no external site opened, backend called or religious interpretation certified.");
  } finally { server.close(); await rm(profile,{recursive:true,force:true}); }
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) main().catch(error=>{console.error(error.message);process.exitCode=2;});
