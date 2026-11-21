import { afterEach, describe, expect, it, vi } from "vitest";
import { generateLiveWithConfig, ProviderUnavailableError } from "./live";
import { readBoundedJsonResponse } from "../../../supabase/functions/_shared/bounded-json-response.ts";

// Fully synthetic responses. These tests never call a real Supabase project,
// incur model costs, authenticate users, or make claims about religious facts.
const origin = "https://abcdefghijklmnopqrst.supabase.co";
const publishableKey = "sb_publishable_test_public_only_123456";
const request = { message: "What is wudu?" };
const call = () => generateLiveWithConfig(request, origin, publishableKey, false);

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("AI transport: strict server response and cancellation boundaries", () => {
  it("accepts a bounded structured Edge response without forwarding credentials", async () => {
    const mockFetch = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      Response.json({ mode: "live", content: "A synthetic test answer." }));
    vi.stubGlobal("fetch", mockFetch);
    await expect(call()).resolves.toEqual({ content: "A synthetic test answer.", mode: "live" });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [endpoint, init] = mockFetch.mock.calls[0];
    expect(String(endpoint)).toBe(origin + "/functions/v1/zakaria-ai-chat");
    expect(init?.credentials).toBe("omit");
    expect(init?.redirect).toBe("error");
    expect(init?.cache).toBe("no-store");
  });

  it("rejects fake or oversized Content-Length rather than relying on its claim", async () => {
    for (const claimed of ["not-a-number", "999999999", "-1"]) {
      vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({mode:"live",content:"test"}), {
        headers: { "content-length": claimed },
      })));
      await expect(call()).rejects.toBeInstanceOf(ProviderUnavailableError);
    }
  });

  it("rejects a streaming body that exceeds the 96 KiB maximum", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new Uint8Array(96 * 1024 + 1))));
    await expect(call()).rejects.toThrow("invalid response");
  });

  it("rejects malformed UTF-8 rather than silently repairing the server response", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new Uint8Array([0xc3, 0x28]))));
    await expect(call()).rejects.toThrow("invalid response");
  });

  it("rejects invalid JSON and malformed response envelopes", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{broken")));
    await expect(call()).rejects.toThrow("invalid response");
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ mode: "live", content: "" })));
    await expect(call()).rejects.toThrow("invalid response");
  });

  it("preserves a valid Unicode JSON response split between stream chunks", async () => {
    const bytes = new TextEncoder().encode(JSON.stringify({ mode: "live", content: "آية" }));
    const split = bytes.indexOf(0xd8) + 1;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, split));
        controller.enqueue(bytes.slice(split));
        controller.close();
      },
    });
    const data = await readBoundedJsonResponse(new Response(body), 1024);
    expect(data).toEqual({ mode: "live", content: "آية" });
  });

  it("makes no request when cancellation is already signalled", async () => {
    const controller = new AbortController();
    controller.abort();
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);
    await expect(generateLiveWithConfig({ ...request, signal: controller.signal },
      origin, publishableKey, false)).rejects.toBeInstanceOf(ProviderUnavailableError);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("rejects a late response when a transport ignores cancellation", async () => {
    const controller = new AbortController();
    vi.stubGlobal("fetch", vi.fn(async () => {
      controller.abort();
      return Response.json({ mode: "live", content: "This late response must never be accepted." });
    }));
    await expect(generateLiveWithConfig({ ...request, signal: controller.signal },
      origin, publishableKey, false)).rejects.toBeInstanceOf(ProviderUnavailableError);
  });

  it("returns promptly when cancelled during a permanently stalled fetch", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    const result = generateLiveWithConfig({ ...request, signal: controller.signal }, origin, publishableKey, false);
    const rejection = expect(result).rejects.toThrow("cancelled");
    await Promise.resolve();
    expect(fetchMock).toHaveBeenCalledOnce();
    controller.abort();
    await rejection;
  });

  it("ends the request after 35 seconds even when the transport ignores abort", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    const result = call();
    const rejection = expect(result).rejects.toThrow("timed out");
    await vi.advanceTimersByTimeAsync(35_000);
    await rejection;
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps a single deadline across network headers and a stalled response body", async () => {
    vi.useFakeTimers();
    const cancelled = vi.fn();
    const response = new Response(new ReadableStream<Uint8Array>({
      cancel: cancelled,
    }));
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(resolve => setTimeout(() => resolve(response), 30_000))));
    const result = call();
    const rejection = expect(result).rejects.toThrow("timed out");
    try {
      await vi.advanceTimersByTimeAsync(30_000);
      expect(response.body?.locked).toBe(true);
      await vi.advanceTimersByTimeAsync(5_000);
      await rejection;
      expect(vi.getTimerCount()).toBe(0);
      expect(cancelled).toHaveBeenCalledOnce();
      expect(response.body?.locked).toBe(false);
    } finally {
      if (!response.body?.locked) await response.body?.cancel();
    }
  });

  it("cancels a stalled reader even if the underlying cancel promise never settles", async () => {
    const controller = new AbortController();
    const cancel = vi.fn(() => new Promise<void>(() => {}));
    const response = new Response(new ReadableStream<Uint8Array>({ cancel }));
    const result = readBoundedJsonResponse(response, 1024, controller.signal);
    const rejection = expect(result).rejects.toMatchObject({ name: "AbortError" });
    controller.abort();
    await rejection;
    expect(cancel).toHaveBeenCalledOnce();
    expect(response.body?.locked).toBe(false);
  });

  it("rejects valid-looking partial JSON from a response cancelled before EOF", async () => {
    const controller = new AbortController();
    const response = new Response(new ReadableStream<Uint8Array>({
      start(stream) { stream.enqueue(new TextEncoder().encode('{"content":"partial"}')); },
    }));
    const result = readBoundedJsonResponse(response, 1024, controller.signal);
    const rejection = expect(result).rejects.toMatchObject({ name: "AbortError" });
    await Promise.resolve();
    controller.abort();
    await rejection;
    expect(response.body?.locked).toBe(false);
  });

  it("does not parse a response if its deadline was already cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    const response = Response.json({ content: "obsolete" });
    await expect(readBoundedJsonResponse(response, 1024, controller.signal))
      .rejects.toMatchObject({ name: "AbortError" });
    expect(response.body?.locked).toBe(false);
  });

  it("does not return a valid late answer after the shared deadline expires", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(resolve =>
      setTimeout(() => resolve(Response.json({ mode: "live", content: "Obsolete answer" })), 36_000))));
    const result = call();
    const rejection = expect(result).rejects.toThrow("timed out");
    await vi.advanceTimersByTimeAsync(35_000);
    await rejection;
    await vi.advanceTimersByTimeAsync(1_000);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not upgrade malformed citation metadata to a verified retrieval link", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({
      mode: "live", content: "Generic explanation for testing.",
      source: { reference: "Surah 2:287", sourceUrl: "https://evil.invalid/fake" },
    })));
    await expect(call()).resolves.toEqual({ mode: "live", content: "Generic explanation for testing." });
  });
});
