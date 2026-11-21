import { spawnSync } from "node:child_process";

/**
 * Fail-closed executable detection with one bounded retry of a timed-out
 * probe. Missing binaries are never retried, and successful --version is
 * only an environment prerequisite, not browser-rendering evidence.
 */
export function selectBrowserExecutable(
  candidates = [process.env.ZAKARIA_TEST_BROWSER, "chromium", "chromium-browser", "google-chrome", "google-chrome-stable"],
  probe = spawnSync,
) {
  const until = performance.now() + 15_000;
  const timedOut = [];
  function tryBinary(binary, limit) {
    const remaining = Math.floor(until - performance.now());
    if (remaining < 1) return null;
    return probe(binary, ["--version"], {
      timeout: Math.min(limit, remaining),
      killSignal: "SIGKILL",
      encoding: "utf8",
      maxBuffer: 64 * 1024,
    });
  }
  for (const binary of new Set(candidates.filter(x => typeof x === "string" && x.length > 0))) {
    const first = tryBinary(binary, 3_000);
    if (!first) break;
    if (first.status === 0) return binary;
    if (first.error?.code === "ETIMEDOUT") timedOut.push(binary);
  }
  // Only retry a timeout, not a nonexistent executable or broken installation.
  if (timedOut.length) {
    const result = tryBinary(timedOut[0], 8_000);
    if (result?.status === 0) return timedOut[0];
  }
  return null;
}
