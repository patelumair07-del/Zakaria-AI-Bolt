#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function gitBlobSha(bytes) {
  const body = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  return createHash("sha1").update(`blob ${body.length}\0`).update(body).digest("hex");
}

export async function verifyArchiveManifest(manifest, readEntry) {
  const errors = [];
  const acceptedArchiveKinds = new Set([
    "historical-source-candidates-not-verified-applied-migrations",
    "historical-source-candidates-plus-server-log-recovered-sql-not-independent-applied-export",
  ]);
  if (!acceptedArchiveKinds.has(manifest?.archive_kind)) {
    errors.push("Manifest archive_kind is missing or unsafe.");
  }
  if (!Array.isArray(manifest?.files) || manifest.files.length === 0) {
    errors.push("Manifest files must be a non-empty array.");
    return { ok: false, checked: 0, errors };
  }

  const seen = new Set();
  let checked = 0;
  for (const entry of manifest.files) {
    const name = entry?.file;
    if (typeof name !== "string" || path.basename(name) !== name || !name.endsWith(".sql")) {
      errors.push(`Invalid archive filename: ${String(name)}`);
      continue;
    }
    if (seen.has(name)) {
      errors.push(`Duplicate manifest filename: ${name}`);
      continue;
    }
    seen.add(name);
    if (!Number.isSafeInteger(entry.bytes) || entry.bytes < 0 || !/^[0-9a-f]{40}$/.test(entry.git_blob_sha || "")) {
      errors.push(`Invalid integrity metadata: ${name}`);
      continue;
    }
    let bytes;
    try {
      bytes = await readEntry(name);
    } catch {
      errors.push(`Missing archive file: ${name}`);
      continue;
    }
    checked += 1;
    if (bytes.length !== entry.bytes) errors.push(`Byte-size mismatch: ${name}`);
    if (gitBlobSha(bytes) !== entry.git_blob_sha) errors.push(`Git blob SHA mismatch: ${name}`);
  }
  return { ok: errors.length === 0 && checked === manifest.files.length, checked, errors };
}

async function main() {
  const args = process.argv.slice(2);
  const manifestArg = args[args.indexOf("--manifest") + 1];
  const archiveArg = args[args.indexOf("--archive-dir") + 1];
  if (!manifestArg || !archiveArg || manifestArg.startsWith("--") || archiveArg.startsWith("--")) {
    console.error("Usage: node scripts/rc102-archive-integrity.mjs --manifest <manifest.json> --archive-dir <directory>");
    process.exitCode = 2;
    return;
  }
  const manifest = JSON.parse(await readFile(path.resolve(manifestArg), "utf8"));
  const archiveDir = path.resolve(archiveArg);
  const result = await verifyArchiveManifest(manifest, (name) => readFile(path.join(archiveDir, name)));
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
