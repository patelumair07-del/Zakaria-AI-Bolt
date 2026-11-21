import { afterEach, describe, expect, it, vi } from "vitest";
import { boundedPublicRest } from "./public-rest-client";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const endpoint = "https://example.supabase.co/rest/v1/private";

describe("authenticated REST requests: abort and deadline ownership", () => {
  it("does not send a pre-aborted request even when fetch ignores AbortSignal", async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchMock = vi.fn(async () => Response.json({ shouldNotReach: true }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(boundedPublicRest(endpoint, {}, response => response.json(),
      { signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects immediately when the owner changes while an uncooperative transport is pending", async () => {
    const controller = new AbortController();
    let finishFetch: ((response: Response) => void) | undefined;
    const fetchMock = vi.fn(() => new Promise<Response>(resolve => { finishFetch = resolve; }));
    vi.stubGlobal("fetch", fetchMock);
    const request = boundedPublicRest(endpoint, {}, response => response.json(),
      { signal: controller.signal });
    expect(fetchMock).toHaveBeenCalledOnce();
    controller.abort();
    await expect(request).rejects.toMatchObject({ name: "AbortError" });
    finishFetch?.(Response.json({ oldAccount: "never show this" }));
  });

  it("rejects a late body even if JSON decoding ignores cancellation", async () => {
    const controller = new AbortController();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ status: "ok" })));
    let finishDecode: ((value: { private: string }) => void) | undefined;
    const consume = vi.fn(() => new Promise<{ private: string }>(resolve => { finishDecode = resolve; }));
    const request = boundedPublicRest(endpoint, {}, consume, { signal: controller.signal });
    await vi.waitFor(() => expect(consume).toHaveBeenCalledOnce());
    controller.abort();
    await expect(request).rejects.toMatchObject({ name: "AbortError" });
    finishDecode?.({ private: "old private data" });
  });

  it("enforces the timeout when fetch never settles or cooperates with abort", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    const request = boundedPublicRest(endpoint, {}, response => response.json(), { timeoutMs: 100 });
    const rejection = expect(request).rejects.toThrow("Timed out");
    await vi.advanceTimersByTimeAsync(100);
    await rejection;
  });

  it("enforces the same deadline while a response body is stalled", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ok: true })));
    const consume = vi.fn(() => new Promise<unknown>(() => {}));
    const request = boundedPublicRest(endpoint, {}, consume, { timeoutMs: 100 });
    await Promise.resolve();
    await Promise.resolve();
    const rejection = expect(request).rejects.toThrow("Timed out");
    await vi.advanceTimersByTimeAsync(100);
    await rejection;
  });

  it("preserves no-cache, no-credentials and no-redirect transport restrictions", async () => {
    const fetchMock = vi.fn(async () => Response.json({ okay: true }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await boundedPublicRest(endpoint,
      { method: "POST", credentials: "include", cache: "force-cache", redirect: "follow" },
      result => result.json());
    expect(response).toEqual({ okay: true });
    expect(fetchMock).toHaveBeenCalledWith(endpoint,
      expect.objectContaining({ method: "POST", credentials: "omit", cache: "no-store",
        redirect: "error", signal: expect.any(AbortSignal) }));
  });

  it("fails on unsafe timeout settings without reaching the network", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(boundedPublicRest(endpoint, {}, response => response.json(), { timeoutMs: Infinity }))
      .rejects.toThrow("Invalid request deadline");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
