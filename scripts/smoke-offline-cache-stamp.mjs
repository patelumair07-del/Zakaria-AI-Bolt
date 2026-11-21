import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stampOfflineCache, verifyOfflineCacheStamp } from "./stamp-offline-cache.mjs";

const worker = 'const CACHE_NAME = "zakaria-shell-v4";\n';
const root = mkdtempSync(join(tmpdir(), "zakaria-cache-stamp-"));
let passed = 0;
function check(name, test) { test(); passed++; console.log("PASS " + name); }
try {
  mkdirSync(join(root, "assets"));
  mkdirSync(join(root, "icons"));
  writeFileSync(join(root, "index.html"), "<html>fixture</html>");
  writeFileSync(join(root, "manifest.webmanifest"), "{}");
  writeFileSync(join(root, "icons/zakaria-mark.svg"), "<svg/>");
  writeFileSync(join(root, "assets/index-abcdefgh.js"), "export default 1;");
  writeFileSync(join(root, "sw.js"), worker);
  let first;
  check("fingerprint stamps a valid namespaced cache", () => {
    first = stampOfflineCache(root, worker);
    assert.match(first, /^zakaria-shell-v4-[a-f0-9]{32}$/);
    assert.ok(readFileSync(join(root, "sw.js"), "utf8").includes(first));
  });
  check("identical build is deterministic and restamping is idempotent", () => {
    assert.equal(stampOfflineCache(root, worker), first);
  });
  check("read-only verification accepts a correctly stamped artifact", () => {
    const before = readFileSync(join(root, "sw.js"), "utf8");
    assert.equal(verifyOfflineCacheStamp(root, worker), first);
    assert.equal(readFileSync(join(root, "sw.js"), "utf8"), before);
  });
  check("read-only verification rejects modified assets without restamping", () => {
    const before = readFileSync(join(root, "sw.js"), "utf8");
    writeFileSync(join(root, "assets/index-abcdefgh.js"), "export default 9;");
    assert.throws(() => verifyOfflineCacheStamp(root, worker), /does not match the artifact/);
    assert.equal(readFileSync(join(root, "sw.js"), "utf8"), before);
    writeFileSync(join(root, "assets/index-abcdefgh.js"), "export default 1;");
  });
  check("read-only verification rejects missing stamp without repair", () => {
    writeFileSync(join(root, "sw.js"), worker);
    assert.throws(() => verifyOfflineCacheStamp(root, worker), /does not match the artifact/);
    assert.equal(readFileSync(join(root, "sw.js"), "utf8"), worker);
    assert.equal(stampOfflineCache(root, worker), first);
  });
  check("changed JavaScript uses a different cache", () => {
    writeFileSync(join(root, "assets/index-abcdefgh.js"), "export default 2;");
    assert.notEqual(stampOfflineCache(root, worker), first);
  });
  check("changed shell uses a different generation even with unchanged JS", () => {
    const previous = stampOfflineCache(root, worker);
    writeFileSync(join(root, "index.html"), "<html>changed</html>");
    assert.notEqual(stampOfflineCache(root, worker), previous);
  });
  check("rollback to identical files recovers original fingerprint", () => {
    writeFileSync(join(root, "assets/index-abcdefgh.js"), "export default 1;");
    writeFileSync(join(root, "index.html"), "<html>fixture</html>");
    assert.equal(stampOfflineCache(root, worker), first);
  });
  check("unexpected worker source fails instead of stamping unsafe content", () => {
    writeFileSync(join(root, "sw.js"), worker + "unexpected();");
    assert.throws(() => stampOfflineCache(root, worker), /differs from reviewed source/);
    writeFileSync(join(root, "sw.js"), worker);
  });
  check("missing entry asset fails closed", () => {
    rmSync(join(root, "assets/index-abcdefgh.js"));
    assert.throws(() => stampOfflineCache(root, worker), /missing compiled JS/);
  });
  console.log("Offline generation build checks: " + passed + "/" + passed + " passed");
} finally { rmSync(root, { force: true, recursive: true }); }
