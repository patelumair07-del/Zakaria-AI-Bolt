import test from "node:test";
import assert from "node:assert/strict";
import { gitBlobSha, verifyArchiveManifest } from "./rc102-archive-integrity.mjs";

const bytes = Buffer.from("select 1;\n");
const entry = { file: "20261127000000_test.sql", bytes: bytes.length, git_blob_sha: gitBlobSha(bytes) };
const manifest = { archive_kind: "historical-source-candidates-not-verified-applied-migrations", files: [entry] };

test("accepts an exact Git blob and byte-size match", async () => {
  const result = await verifyArchiveManifest(manifest, async () => bytes);
  assert.equal(result.ok, true);
  assert.equal(result.checked, 1);
  assert.deepEqual(result.errors, []);
});

test("rejects altered SQL content even when filename is unchanged", async () => {
  const result = await verifyArchiveManifest(manifest, async () => Buffer.from("drop table users;\n"));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((x) => x.startsWith("Git blob SHA mismatch:")));
});

test("rejects missing archive files", async () => {
  const result = await verifyArchiveManifest(manifest, async () => { throw new Error("missing"); });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((x) => x.startsWith("Missing archive file:")));
});

test("rejects path traversal and duplicate manifest names", async () => {
  const unsafe = { ...manifest, files: [{ ...entry, file: "../escape.sql" }, entry, entry] };
  const result = await verifyArchiveManifest(unsafe, async () => bytes);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((x) => x.startsWith("Invalid archive filename:")));
  assert.ok(result.errors.some((x) => x.startsWith("Duplicate manifest filename:")));
});

test("fails closed when archive is mislabeled as applied migrations", async () => {
  const result = await verifyArchiveManifest({ ...manifest, archive_kind: "applied-migrations" }, async () => bytes);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((x) => x.includes("archive_kind")));
});

test("accepts the explicit server-log-recovered archive classification", async () => {
  const result = await verifyArchiveManifest({
    ...manifest,
    archive_kind: "historical-source-candidates-plus-server-log-recovered-sql-not-independent-applied-export",
  }, async () => bytes);
  assert.equal(result.ok, true);
});
