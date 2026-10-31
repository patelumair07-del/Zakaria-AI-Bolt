/* Static app-shell cache only. Never cache chat, auth, API, or user-specific responses. */
const CACHE_NAME = "zakaria-shell-v3";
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
        await reader.cancel();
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
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("zakaria-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || PRIVATE_OR_API_PATH.test(url.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.status < 500) return response;
        return (await caches.match("/index.html")) || response;
      } catch {
        return (await caches.match("/index.html")) || Response.error();
      }
    })());
    return;
  }

  // Only Vite's public app bundle and explicit app-shell files qualify.
  // Do not cache arbitrary same-origin /user/.../private.png or /data/*.js.
  const staticAsset = /^\/assets\/[A-Za-z0-9_.\-]+\.(?:js|css|svg|png|webp|ico|woff2?)$/i.test(url.pathname) ||
    /^\/icons\/[A-Za-z0-9_.\-]+\.(?:svg|png|webp|ico)$/i.test(url.pathname) ||
    url.pathname === "/manifest.webmanifest";
  if (staticAsset && !url.search) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          const cacheControl = response.headers.get("cache-control") || "";
          const vary = response.headers.get("vary") || "";
          if (response.ok && response.type === "basic" &&
              !/\b(?:private|no-store)\b/i.test(cacheControl) &&
              !/\b(?:cookie|authorization)\b/i.test(vary) &&
              !request.headers.has("authorization")) {
            const copy = response.clone();
            // A fetch event may finish before an untracked asynchronous cache
            // write. Keep the worker alive until this safe asset is stored.
            const storing = caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
            event.waitUntil?.(storing);
          }
          return response;
        });
      })
    );
  }
});
