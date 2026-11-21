/* Static app-shell cache only. Never cache chat, auth, API, or user-specific responses. */
const CACHE_NAME = "zakaria-shell-v4";
const APP_SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icons/zakaria-mark.svg"];
const PRIVATE_OR_API_PATH = /^\/(?:functions\/v1|rest\/v1|auth\/v1|api)(?:\/|$)/i;

/**
 * A newly installed worker does NOT control the first page load. If we cache
 * only index.html on install, an immediate offline reload cannot start React:
 * Vite's entry JS/CSS were fetched before this worker could intercept them.
 * Precache only the verified, content-addressed entry assets referenced by
 * our own built HTML. User content and API responses never qualify.
 */
function compiledEntryAssets(html) {
  const attrs = (tag, name) => {
    const hit = new RegExp(`\\b${name}\\s*=\\s*(["'])([^"'<>]+)\\1`, "i").exec(tag);
    return hit ? hit[2] : "";
  };
  const assets = new Set();
  let entryScripts = 0;
  for (const match of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const tag = match[0];
    if (/^<script\b/i.test(tag) && attrs(tag, "type") === "module") {
      const src = attrs(tag, "src");
      if (!/^\/assets\/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{6,}\.js$/.test(src)) {
        throw new Error("Invalid React bundle entrypoint");
      }
      assets.add(src);
      entryScripts++;
    } else if (/^<link\b/i.test(tag)) {
      const rel = attrs(tag, "rel");
      const href = attrs(tag, "href");
      if (/(?:^|\s)stylesheet(?:\s|$)/i.test(rel) &&
          /^\/assets\/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{6,}\.css$/.test(href)) {
        assets.add(href);
      }
      if (/(?:^|\s)modulepreload(?:\s|$)/i.test(rel)) {
        if (!/^\/assets\/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{6,}\.js$/.test(href)) {
          throw new Error("Invalid React modulepreload chunk");
        }
        assets.add(href);
      }
    }
  }
  if (entryScripts !== 1 || assets.size > 12) throw new Error("Missing or ambiguous React bundle entrypoint");
  return [...assets];
}

/** Bound both declared and streamed bytes, rather than trusting Content-Length. */
async function readBoundedBytes(response, limit) {
  const length = response.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > limit)) {
    throw new Error("Compiled shell/asset exceeds offline limit");
  }
  if (!response.body) throw new Error("Missing compiled asset body");
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > limit) {
        void reader.cancel().catch(() => {});
        throw new Error("Compiled shell/asset exceeds offline limit");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    const entry = await cache.match("/index.html");
    if (!entry) throw new Error("Missing offline React app shell");
    const html = new TextDecoder("utf-8", { fatal: true }).decode(await readBoundedBytes(entry, 512 * 1024));
    const assets = compiledEntryAssets(html);
    // Check actual MIME + response size before caching. Some hosts return
    // index.html with status 200 for a missing /assets/... file; blindly
    // caching that as JS would make an offline boot look ready but fail.
    for (const asset of assets) {
      const response = await fetch(asset, {
        redirect: "error", credentials: "omit", cache: "no-store",
      });
      const expectedMime = asset.endsWith(".css") ? /^text\/css(?:;|$)/i : /^(?:text|application)\/javascript(?:;|$)/i;
      const cacheControl = response.headers.get("cache-control") || "";
      const vary = response.headers.get("vary") || "";
      const declared = Number(response.headers.get("content-length") || "0");
      if (!response.ok || response.redirected || response.type !== "basic" ||
          !expectedMime.test(response.headers.get("content-type") || "") ||
          /\b(?:private|no-store)\b/i.test(cacheControl) ||
          /\b(?:cookie|authorization)\b/i.test(vary) ||
          !Number.isSafeInteger(declared) || declared > 5 * 1024 * 1024) {
        throw new Error("Unsafe or missing compiled React asset");
      }
      const bytes = await readBoundedBytes(response, 5 * 1024 * 1024);
      // Fetch exposes decoded bytes, even when the wire response was gzip/br.
      // Reusing Content-Encoding/Length on a new decoded Response can corrupt
      // the cached JS/CSS when the browser loads it offline.
      const decodedHeaders = new Headers(response.headers);
      decodedHeaders.delete("content-encoding");
      decodedHeaders.delete("content-length");
      decodedHeaders.delete("transfer-encoding");
      await cache.put(asset, new Response(bytes, { status: 200, headers: decodedHeaders }));
    }
    // New release caches have their own names. Do not force an update while
    // older tabs may still need lazy assets from the previous application.
    // A first install can activate immediately; upgrades wait for old clients.
    if (!self.registration?.active) await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("zakaria-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Never search unrelated caches, including a previous installation's shell.
async function currentCacheMatch(request) {
  try { return await (await caches.open(CACHE_NAME)).match(request); }
  catch { return undefined; }
}

function assetMime(path) {
  if (path.endsWith(".js")) return /^(?:text|application)\/javascript(?:;|$)/i;
  if (path.endsWith(".css")) return /^text\/css(?:;|$)/i;
  if (path.endsWith(".svg")) return /^image\/svg\+xml(?:;|$)/i;
  if (path.endsWith(".png")) return /^image\/png(?:;|$)/i;
  if (path.endsWith(".webp")) return /^image\/webp(?:;|$)/i;
  if (path.endsWith(".ico")) return /^image\/(?:x-icon|vnd\.microsoft\.icon)(?:;|$)/i;
  if (path.endsWith(".woff2")) return /^font\/woff2(?:;|$)/i;
  if (path.endsWith(".woff")) return /^font\/woff(?:;|$)/i;
  if (path === "/manifest.webmanifest") return /^application\/(?:manifest\+json|json)(?:;|$)/i;
  return null;
}

async function storePublicAsset(request, response, path) {
  const mime = assetMime(path);
  const cacheControl = response.headers.get("cache-control") || "";
  const vary = response.headers.get("vary") || "";
  if (response.status !== 200 || response.redirected || response.type !== "basic" ||
      !mime || !mime.test(response.headers.get("content-type") || "") ||
      /\b(?:private|no-store)\b/i.test(cacheControl) ||
      /\b(?:cookie|authorization)\b/i.test(vary) || vary.trim() === "*" ||
      response.headers.has("content-range")) return;
  const bytes = await readBoundedBytes(response.clone(), 5 * 1024 * 1024);
  const headers = new Headers(response.headers);
  headers.delete("content-encoding");
  headers.delete("content-length");
  headers.delete("transfer-encoding");
  const copy = new Response(bytes, { status: 200, headers });
  const cache = await caches.open(CACHE_NAME);
  await cache.put(request, copy);
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || PRIVATE_OR_API_PATH.test(url.pathname) ||
      url.search || request.headers.has("authorization") || request.headers.has("range")) return;

  if (request.mode === "navigate") {
    // All React routes use hashes. Do not substitute the app shell for an
    // unrelated path, authentication callback, or query-bearing request.
    if (url.pathname !== "/" && url.pathname !== "/index.html") return;
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.status < 500) return response;
        return (await currentCacheMatch("/index.html")) || response;
      } catch {
        return (await currentCacheMatch("/index.html")) || Response.error();
      }
    })());
    return;
  }

  // Only Vite's public app bundle and explicit app-shell files qualify.
  const staticAsset = /^\/assets\/[A-Za-z0-9_.\-]+\.(?:js|css|svg|png|webp|ico|woff2?)$/i.test(url.pathname) ||
    /^\/icons\/[A-Za-z0-9_.\-]+\.(?:svg|png|webp|ico)$/i.test(url.pathname) ||
    url.pathname === "/manifest.webmanifest";
  if (staticAsset && !url.search) {
    let storing = Promise.resolve();
    const responsePromise = (async () => {
      const cached = await currentCacheMatch(request);
      if (cached) return cached;
      const response = await fetch(request);
      // A 200 HTML fallback, partial body, oversized asset, or wrong MIME
      // must never poison a content-addressed JavaScript/CSS cache entry.
      if (response.ok) {
        storing = storePublicAsset(request, response, url.pathname).catch(() => undefined);
      }
      return response;
    })();
    event.respondWith(responsePromise);
    // Register synchronously; waitUntil called after the fetch task has
    // finished may be rejected by the browser.
    event.waitUntil?.(responsePromise.then(() => storing, () => undefined));
  }
});
