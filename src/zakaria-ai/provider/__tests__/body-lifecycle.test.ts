import { afterEach, describe, expect, it, vi } from "vitest";
import { generateLiveWithConfig } from "../live";

const origin = "https://abcdefghijklmnopqrst.supabase.co";
const key = "sb_publishable_synthetic_v153_public_only";
const encoder = new TextEncoder();
const generate = (signal?: AbortSignal) => generateLiveWithConfig(
  { message: "Explain wudu", signal }, origin, key, false,
);

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

function streamResponse(status = 200, headers: Record<string, string> = {}, chunk?: Uint8Array) {
  const cancelled = vi.fn();
  const body = new ReadableStream<Uint8Array>({
    start(controller) { if (chunk) controller.enqueue(chunk); },
    cancel: cancelled,
  });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status, headers })));
  return cancelled;
}

describe("Supabase chat response-body lifecycle", () => {
  it("times out a body that stalls after successful headers", async () => {
    vi.useFakeTimers();
    const cancelled = streamResponse();
    const result = expect(generate()).rejects.toThrow("timed out");
    await vi.advanceTimersByTimeAsync(35_000);
    await result;
    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels a pending body read when the user stops", async () => {
    const cancelled = streamResponse();
    const controller = new AbortController();
    const result = expect(generate(controller.signal)).rejects.toThrow();
    await Promise.resolve();
    controller.abort();
    await result;
    expect(cancelled).toHaveBeenCalledTimes(1);
  });

  it("does not accept valid JSON delivered just before cancellation", async () => {
    const controller = new AbortController();
    const cancelled = streamResponse(200, {}, encoder.encode(JSON.stringify({ content: "fixture", mode: "live" })));
    const result = expect(generate(controller.signal)).rejects.toThrow();
    await Promise.resolve();
    controller.abort();
    await result;
    expect(cancelled).toHaveBeenCalledTimes(1);
  });

  it("releases an oversized declared body without waiting for it", async () => {
    const cancelled = streamResponse(200, { "content-length": String(96 * 1024 + 1) });
    await expect(generate()).rejects.toThrow("invalid response");
    expect(cancelled).toHaveBeenCalledTimes(1);
  });

  it("releases a chunked response when actual bytes exceed the limit", async () => {
    const cancelled = streamResponse(200, {}, new Uint8Array(96 * 1024 + 1));
    await expect(generate()).rejects.toThrow("invalid response");
    expect(cancelled).toHaveBeenCalledTimes(1);
  });

  it.each([401, 429, 500, 504])("releases ignored HTTP %i bodies", async status => {
    const cancelled = streamResponse(status);
    await expect(generate()).rejects.toThrow();
    expect(cancelled).toHaveBeenCalledTimes(1);
  });

  it("returns valid responses and removes the deadline", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ content: "Synthetic response.", mode: "live" }))));
    await expect(generate()).resolves.toMatchObject({ content: "Synthetic response.", mode: "live" });
    expect(vi.getTimerCount()).toBe(0);
  });
});
