/**
 * Stamp the copied service worker with a deterministic compiled-build cache ID.
 * A new deployment must install into its own cache even when public/sw.js was
 * not edited. This prevents a failing installation overwriting the active
 * worker's app shell. No network, no environment values, no credentials.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, lstatSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const workerMarker = 'const CACHE_NAME = "zakaria-shell-v4";';
const stampedMarker = /const CACHE_NAME = "zakaria-shell-v4-[a-f0-9]{32}";/g;
const shell = ["index.html", "manifest.webmanifest", "icons/zakaria-mark.svg"];

function computeOfflineWorker(directory, workerSource) {
  const root = resolve(directory);
  if (typeof workerSource !== "string" || workerSource.split(workerMarker).length !== 2) {
    throw new Error("Offline cache stamp: expected exactly one worker marker.");
  }
  const workerPath = join(root, "sw.js");
  const copied = readFileSync(workerPath, "utf8");
  if (copied.replace(stampedMarker, workerMarker) !== workerSource) {
    throw new Error("Offline cache stamp: built worker differs from reviewed source.");
  }

  const assets = readdirSync(join(root, "assets"), { withFileTypes: true });
  if (!assets.some(entry => entry.isFile() && entry.name.endsWith(".js"))) {
    throw new Error("Offline cache stamp: missing compiled JS.");
  }
  const paths = [...shell];
  for (const entry of assets) {
    if (!entry.isFile() || !/^[A-Za-z0-9_.-]+$/.test(entry.name)) {
      throw new Error("Offline cache stamp: unsafe or unsupported asset.");
    }
    paths.push("assets/" + entry.name);
  }
  const fingerprint = createHash("sha256").update(workerSource).update("\0");
  for (const path of paths.sort()) {
    const target = join(root, path);
    const stat = lstatSync(target);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 8 * 1024 * 1024) {
      throw new Error("Offline cache stamp: invalid build asset.");
    }
    const contentHash = createHash("sha256").update(readFileSync(target)).digest("hex");
    fingerprint.update(path).update("\0").update(contentHash).update("\0");
  }
  const cacheName = "zakaria-shell-v4-" + fingerprint.digest("hex").slice(0, 32);
  const stamped = workerSource.replace(workerMarker, 'const CACHE_NAME = "' + cacheName + '";');
  return { workerPath, copied, cacheName, stamped };
}

export function stampOfflineCache(directory, workerSource) {
  const { workerPath, cacheName, stamped } = computeOfflineWorker(directory, workerSource);
  writeFileSync(workerPath, stamped, "utf8");
  return cacheName;
}

/** Read-only release check: never repair a stale stamp during verification. */
export function verifyOfflineCacheStamp(directory, workerSource) {
  const { copied, cacheName, stamped } = computeOfflineWorker(directory, workerSource);
  if (copied !== stamped) throw new Error("Offline cache stamp: compiled worker does not match the artifact.");
  return cacheName;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const projectRoot = fileURLToPath(new URL("../", import.meta.url));
    const source = readFileSync(join(projectRoot, "public/sw.js"), "utf8");
    const name = stampOfflineCache(join(projectRoot, "dist"), source);
    console.log("PASS: compiled offline cache generation stamped: " + name);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Offline cache stamp failed");
    process.exitCode = 2;
  }
}
