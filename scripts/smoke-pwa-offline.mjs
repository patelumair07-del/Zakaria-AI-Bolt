import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const read = (file) => readFileSync(resolve(root, file), "utf8");
const worker = read("public/sw.js");
const manifestText = read("public/manifest.webmanifest");
const manifest = JSON.parse(manifestText);
const html = read("index.html");
const main = read("src/main.tsx");
let passed = 0;
const check = (condition, message) => {
  assert.ok(condition, message);
  passed += 1;
  console.log(`PASS ${passed}: ${message}`);
};

check(manifest.name === "Zakaria AI — Dewsbury", "manifest names the Zakaria AI app");
check(manifest.lang === "en-GB", "manifest uses UK English locale");
check(manifest.display === "standalone", "manifest supports installable standalone display");
check(manifest.start_url === "/" && manifest.scope === "/", "manifest scope is limited to the app root");
check(manifest.icons.some((icon) => icon.src === "/icons/zakaria-mark.svg"), "manifest declares the supplied app icon");
check(existsSync(resolve(root, "public/icons/zakaria-mark.svg")), "declared app icon exists");
check(html.includes('rel="manifest" href="/manifest.webmanifest"'), "HTML links the web app manifest");
check(main.includes('import.meta.env.PROD') && main.includes('navigator.serviceWorker.register("/sw.js")'), "service worker registers only for production builds");
check(worker.includes('const APP_SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icons/zakaria-mark.svg"]'), "offline cache is limited to the static app shell");
check(worker.includes("if (request.method !== \"GET\") return"), "non-GET requests are never intercepted or cached");
check(worker.includes("url.origin !== self.location.origin"), "cross-origin requests bypass the service worker cache");
check(worker.includes("functions\\/v1|rest\\/v1|auth\\/v1|api"), "API, auth and Supabase function paths bypass caching");
check(worker.includes('request.mode === "navigate"') && worker.includes('currentCacheMatch("/index.html")'), "offline navigation falls back to the cached app shell");
check(worker.includes("Only Vite's public app bundle") && worker.includes("if (staticAsset && !url.search)") && worker.includes("cache.put(request, copy)"), "only explicit public app assets without query tokens can be cached dynamically");
check(!worker.includes("caches.match(request).then((cached) => cached || fetch(request).then((response) => caches.open(CACHE_NAME).then((cache) => cache.put(request, response))))"), "no blanket cache-all GET response strategy is present");

console.log(`\nPWA offline-shell checks passed: ${passed}/15`);
