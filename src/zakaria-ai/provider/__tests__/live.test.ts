import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  liveProvider,
  ProviderNotConfiguredError,
  ProviderUnavailableError,
} from "../live";
import type { AiProviderRequest } from "../types";

const mockRequest: AiProviderRequest = { message: "Hello" };

function mockFetch(response: Response) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
}

function mockFetchError(error: unknown) {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(error));
}

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "sb_publishable_synthetic_v133_public_only");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("liveProvider", () => {
  it("reports a missing Supabase URL as not configured", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderNotConfiguredError);
  });

  it("reports a missing Supabase anon key as not configured", async () => {
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderNotConfiguredError);
  });

  it("reports isLive as true", () => {
    expect(liveProvider.isLive).toBe(true);
  });

  it("throws ProviderNotConfiguredError when edge function returns not-configured", async () => {
    mockFetch(
      new Response(
        JSON.stringify({
          content: "Live AI is not configured yet.",
          mode: "not-configured",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderNotConfiguredError);
  });

  it("returns live response when mode is 'live'", async () => {
    mockFetch(
      new Response(
        JSON.stringify({
          content: "This is a live AI response.",
          mode: "live",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const result = await liveProvider.generate(mockRequest);
    expect(result.mode).toBe("live");
    expect(result.content).toBe("This is a live AI response.");
  });

  it("returns fixed safeguarding-review content without labelling it as live AI", async () => {
    mockFetch(new Response(JSON.stringify({ content: "Fixed support response.", mode: "safeguarding-review" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));

    const result = await liveProvider.generate(mockRequest);
    expect(result.mode).toBe("demo");
    expect(result.content).toBe("Fixed support response.");
  });

  it("returns fixed scholar escalation content without labelling it as live AI", async () => {
    mockFetch(new Response(JSON.stringify({ content: "Ask a qualified scholar.", mode: "scholar-escalation" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));

    const result = await liveProvider.generate(mockRequest);
    expect(result.mode).toBe("demo");
    expect(result.content).toBe("Ask a qualified scholar.");
  });

  it("throws ProviderUnavailableError on 429 rate limit", async () => {
    mockFetch(
      new Response(JSON.stringify({ error: "rate limited" }), { status: 429 }),
    );

    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderUnavailableError);
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow("Too many requests");
  });

  it("gives an honest message when the explicit Qur'an source lookup fails", async () => {
    mockFetch(new Response(JSON.stringify({ error: "quran_source_unavailable" }), { status: 424 }));

    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderUnavailableError);
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow("I couldn’t retrieve that Qur’an verse");
  });

  it("throws ProviderUnavailableError on 504 timeout", async () => {
    mockFetch(
      new Response(JSON.stringify({ error: "timeout" }), { status: 504 }),
    );

    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderUnavailableError);
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow("timed out");
  });

  it("throws ProviderUnavailableError on 500 server error", async () => {
    mockFetch(
      new Response(JSON.stringify({ error: "internal" }), { status: 500 }),
    );

    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderUnavailableError);
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow("encountered an error");
  });

  it("throws ProviderUnavailableError on 401 auth failure", async () => {
    mockFetch(
      new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 }),
    );

    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderUnavailableError);
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow("encountered an error");
  });

  it("throws ProviderUnavailableError on invalid JSON response", async () => {
    mockFetch(
      new Response("not json", { status: 200, headers: { "Content-Type": "application/json" } }),
    );

    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderUnavailableError);
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow("invalid response");
  });

  it("throws ProviderUnavailableError (timeout) when fetch aborts", async () => {
    const abortError = new DOMException("Aborted", "AbortError");
    mockFetchError(abortError);

    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderUnavailableError);
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow("timed out");
  });

  it("throws ProviderUnavailableError on network failure", async () => {
    mockFetchError(new TypeError("Failed to fetch"));

    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderUnavailableError);
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow("Could not reach");
  });

  it("sends the Supabase public API key header and normalizes a trailing URL slash", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://test.supabase.co/");
    let capturedUrl = "";
    let capturedHeaders: HeadersInit | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string, opts: RequestInit) => {
        capturedUrl = url;
        capturedHeaders = opts.headers;
        return Promise.resolve(new Response(JSON.stringify({ content: "ok", mode: "live" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }));
      }),
    );

    await liveProvider.generate(mockRequest);

    expect(capturedUrl).toBe("https://test.supabase.co/functions/v1/zakaria-ai-chat");
    expect(capturedHeaders).toMatchObject({ apikey: "sb_publishable_synthetic_v133_public_only" });
    expect((capturedHeaders as Record<string, string>)?.Authorization).toBeUndefined();
  });

  it("truncates history to 20 messages", async () => {
    const history = Array.from({ length: 30 }, (_, i) => ({
      id: `msg-${i}`,
      role: "user" as const,
      content: `Message ${i}`,
      status: "demo" as const,
      timestamp: Date.now() + i,
    }));

    let capturedBody: string | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((_url: string, opts: RequestInit) => {
        capturedBody = opts.body as string;
        return Promise.resolve(
          new Response(
            JSON.stringify({ content: "ok", mode: "live" }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }),
    );

    await liveProvider.generate({ message: "test", history });

    const parsed = JSON.parse(capturedBody!);
    expect(parsed.history).toHaveLength(20);
    expect(parsed.history[0].content).toBe("Message 10");
  });

  it("does not expose API keys or secrets in the request body", async () => {
    let capturedBody: string | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((_url: string, opts: RequestInit) => {
        capturedBody = opts.body as string;
        return Promise.resolve(
          new Response(
            JSON.stringify({ content: "ok", mode: "live" }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }),
    );

    await liveProvider.generate({ message: "test" });

    const bodyStr = capturedBody!.toLowerCase();
    expect(bodyStr).not.toContain("key");
    expect(bodyStr).not.toContain("secret");
    expect(bodyStr).not.toContain("token");
    expect(bodyStr).not.toContain("password");
  });

  it("ProviderNotConfiguredError and ProviderUnavailableError are distinct types", async () => {
    expect(ProviderNotConfiguredError).not.toBe(ProviderUnavailableError);

    const notConfigured = new ProviderNotConfiguredError();
    const unavailable = new ProviderUnavailableError("test");

    expect(notConfigured).not.toBeInstanceOf(ProviderUnavailableError);
    expect(unavailable).not.toBeInstanceOf(ProviderNotConfiguredError);
    expect(notConfigured).toBeInstanceOf(Error);
    expect(unavailable).toBeInstanceOf(Error);
  });
});

describe("ProviderNotConfiguredError", () => {
  it("is an Error instance with the correct name", () => {
    const err = new ProviderNotConfiguredError();
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("ProviderNotConfiguredError");
  });
});

describe("ProviderUnavailableError", () => {
  it("is an Error instance with the correct name", () => {
    const err = new ProviderUnavailableError("service down");
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("ProviderUnavailableError");
    expect(err.message).toBe("service down");
  });

  it("preserves the provided message for the chat hook to surface", () => {
    const err = new ProviderUnavailableError("Custom error message");
    expect(err.message).toBe("Custom error message");
  });
});
