import test from "node:test";
import assert from "node:assert/strict";
import { readBoundedTextBody } from "../supabase/functions/_shared/bounded-request-body.ts";

const request = (body, headers = {}) => new Request("https://example.test/delete", {
  method: "POST",
  headers,
  body,
  ...(body instanceof ReadableStream ? { duplex: "half" } : {}),
});

test("accepts a valid body within the byte limit", async () => {
  const body = '{"confirm":"DELETE"}';
  assert.equal(await readBoundedTextBody(request(body), 1024), body);
});

test("accepts exactly the byte limit, including multibyte UTF-8", async () => {
  const body = "é".repeat(512);
  assert.equal(Buffer.byteLength(body, "utf8"), 1024);
  assert.equal(await readBoundedTextBody(request(body), 1024), body);
});

test("rejects multibyte text that exceeds the byte limit despite a shorter character count", async () => {
  const body = "é".repeat(513);
  assert.equal(body.length, 513);
  assert.equal(Buffer.byteLength(body, "utf8"), 1026);
  assert.equal(await readBoundedTextBody(request(body), 1024), null);
});

test("rejects a declared oversized body before reading", async () =>
  assert.equal(await readBoundedTextBody(request("ok", { "Content-Length": "1025" }), 1024), null);
});

test("enforces streamed bytes when Content-Length is absent", async () => {
  assert.equal(await readBoundedTextBody(request("x".repeat(1025)), 1024), null);
});

test("enforces streamed bytes when Content-Length understates the body", async () => {
  assert.equal(await readBoundedTextBody(request("x".repeat(1025), { "Content-Length": "1" }), 1024), null);
});

test("rejects malformed Content-Length", async () => {
  assert.equal(await readBoundedTextBody(request("ok", { "Content-Length": "1, 2" }), 1024), null);
});

test("rejects invalid UTF-8 instead of replacing invalid bytes", async () => {
  const stream = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array([0xc3, 0x28])); controller.close(); } });
  assert.equal(await readBoundedTextBody(request(stream), 1024), null);
});

test("cancels the stream as soon as its byte limit is exceeded", async () => {
  let cancelled = false;
  const stream = new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(1025)); },
    cancel() { cancelled = true; },
  });
  assert.equal(await readBoundedTextBody(request(stream), 1024), null);
  assert.equal(cancelled, true);
});

test("returns an empty string for a bodyless request", async () => {
  assert.equal(await readBoundedTextBody(request(undefined), 1024), "");
});

test("rejects negative and fractional byte limits", async () => {
  assert.equal(await readBoundedTextBody(request("ok"), -1), null);
  assert.equal(await readBoundedTextBody(request("ok"), 1.5), null);
});
