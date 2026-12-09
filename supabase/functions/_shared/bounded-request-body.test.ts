import { readBoundedTextBody } from "./bounded-request-body.ts";

Deno.test("bounded body reader accepts an in-limit body", async () => {
  const request = new Request("https://example.test/delete", { method: "POST", body: '{"confirm":"DELETE"}' });
  if (request.headers.has("content-length")) throw new Error("Test runtime unexpectedly injected Content-Length");
  const body = await readBoundedTextBody(request, 1024);
  if (body !== '{"confirm":"DELETE"}') throw new Error("Expected the complete request body");
});

Deno.test("bounded body reader rejects a declared oversized body before reading", async () => {
  const request = new Request("https://example.test/delete", {
    method: "POST",
    headers: { "Content-Length": "1025" },
    body: '{"confirm":"DELETE"}',
  });
  const body = await readBoundedTextBody(request, 1024);
  if (body !== null) throw new Error("Expected declared oversized body to be rejected");
});

Deno.test("bounded body reader counts streamed bytes when Content-Length is absent", async () => {
  const request = new Request("https://example.test/delete", { method: "POST", body: "x".repeat(1025) });
  const body = await readBoundedTextBody(request, 1024);
  if (body !== null) throw new Error("Expected streamed oversized body to be rejected");
});

Deno.test("bounded body reader enforces the byte cap even when Content-Length lies", async () => {
  const request = new Request("https://example.test/delete", {
    method: "POST",
    headers: { "Content-Length": "1" },
    body: "x".repeat(1025),
  });
  const body = await readBoundedTextBody(request, 1024);
  if (body !== null) throw new Error("Expected streamed byte count to override the understated header");
});

Deno.test("bounded body reader rejects malformed Content-Length", async () => {
  const request = new Request("https://example.test/delete", {
    method: "POST",
    headers: { "Content-Length": "1, 2" },
    body: "ok",
  });
  const body = await readBoundedTextBody(request, 1024);
  if (body !== null) throw new Error("Expected malformed Content-Length to be rejected");
});

Deno.test("bounded body reader rejects invalid UTF-8", async () =>
  const request = new Request("https://example.test/delete", {
    method: "POST",
    body: new Uint8Array([0xc3, 0x28]),
  });
  const body = await readBoundedTextBody(request, 1024);
  if (body !== null) throw new Error("Expected invalid UTF-8 to be rejected");
});

Deno.test("bounded body reader rejects invalid size limits", async () => {
  const request = new Request("https://example.test/delete", { method: "POST", body: "ok" });
  if (await readBoundedTextBody(request, -1) !== null) throw new Error("Negative limit must be rejected");
  if (await readBoundedTextBody(request, 1.5) !== null) throw new Error("Fractional limit must be rejected");
});

Deno.test("bounded body rejection does not wait for stalled early cancellation", async () => {
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(new Uint8Array([0x78])); },
    cancel() { cancelled = true; return new Promise<void>(() => {}); },
  });
  const request = new Request("https://example.test/delete", {
    method: "POST",
    headers: { "Content-Length": "1025" },
    body: stream,
    // Deno's Request implementation accepts the stream body directly.
  });
  const body = await readBoundedTextBody(request, 1024);
  if (body !== null || !cancelled) throw new Error("Expected immediate rejection and cancellation");
});

Deno.test("bounded body rejection does not wait for stalled streamed cancellation", async () => {
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(new Uint8Array(1025)); },
    cancel() { cancelled = true; return new Promise<void>(() => {}); },
  });
  const request = new Request("https://example.test/delete", { method: "POST", body: stream });
  const body = await readBoundedTextBody(request, 1024);
  if (body !== null || !cancelled) throw new Error("Expected immediate streamed rejection and cancellation");
});

Deno.test("bounded body reader decodes a multibyte character split across chunks", async () => {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array([0xc3]));
      controller.enqueue(new Uint8Array([0xa9]));
      controller.close();
    },
  });
  const request = new Request("https://example.test/delete", { method: "POST", body: stream });
  const body = await readBoundedTextBody(request, 2);
  if (body !== "é") throw new Error("Expected split UTF-8 chunks to decode correctly");
});

Deno.test("bounded body reader accepts leading zeroes in decimal Content-Length", async () => {
  const request = new Request("https://example.test/delete", {
    method: "POST",
    headers: { "Content-Length": "0002" },
    body: "ok",
  });
  const body = await readBoundedTextBody(request, 2);
  if (body !== "ok") throw new Error("Expected a valid decimal Content-Length with leading zeroes");
});

Deno.test("bounded body reader rejects unsafe integer Content-Length", async () => {
  const request = new Request("https://example.test/delete", {
    method: "POST",
    headers: { "Content-Length": "9007199254740992" },
    body: "ok",
  });
  const body = await readBoundedTextBody(request, 1024);
  if (body !== null) throw new Error("Expected an unsafe Content-Length integer to be rejected");
});
