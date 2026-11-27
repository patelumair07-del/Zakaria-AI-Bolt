import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  liveProvider,
  ProviderNotConfiguredError,
  ProviderUnavailableError,
  configureAiSessionTokenSupplier,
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
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "test-anon-key");
  configureAiSessionTokenSupplier(async () => "mock-user-session-token-for-tests-only");
});

afterEach(() => {
  configureAiSessionTokenSupplier(null);
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("liveProvider", () => {
  it("reports isLive as true", () => {
    expect(liveProvider.isLive).toBe(true);
  });

  it("never sends a public anon key as the bearer token", async () => {
    const spy = vi.fn().mockResolvedValue(new Response(JSON.stringify({content:"ok",mode:"live"}),{status:200}));
    vi.stubGlobal("fetch", spy);
    await liveProvider.generate(mockRequest);
    const opts=spy.mock.calls[0][1] as RequestInit;
    const headers=opts.headers as Record<string,string>;
    expect(headers.apikey).toBe("test-anon-key");
    expect(headers.Authorization).toBe("Bearer mock-user-session-token-for-tests-only");
    expect(headers.Authorization).not.toContain("test-anon-key");
  });
  it("fails closed without a signed-in session token and makes no request", async () => {
    const spy=vi.fn();
    vi.stubGlobal("fetch",spy);
    configureAiSessionTokenSupplier(null);
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderNotConfiguredError);
    expect(spy).not.toHaveBeenCalled();
  });
  it("fails closed if a supplier gives the public key instead of a JWT", async () => {
    const spy=vi.fn();
    vi.stubGlobal("fetch",spy);
    configureAiSessionTokenSupplier(async () => "test-anon-key");
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderNotConfiguredError);
    expect(spy).not.toHaveBeenCalled();
  });
  it("blocks non-Supabase or HTTP destinations before exposing a token", async () => {
    const spy=vi.fn();
    vi.stubGlobal("fetch",spy);
    vi.stubEnv("VITE_SUPABASE_URL", "https://attacker.example");
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderNotConfiguredError);
    vi.stubEnv("VITE_SUPABASE_URL", "http://test.supabase.co");
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderNotConfiguredError);
    expect(spy).not.toHaveBeenCalled();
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

  it("throws ProviderUnavailableError on 429 rate limit", async () => {
    mockFetch(
      new Response(JSON.stringify({ error: "rate limited" }), { status: 429 }),
    );

    await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderUnavailableError);
    await expect(liveProvider.generate(mockRequest)).rejects.toThrow("Too many requests");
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

describe("RC34 protected AI transport",()=>{
 it("rejects a pending token after logout or account switch",async()=>{
  let resolveToken:(value:string)=>void=()=>{};
  configureAiSessionTokenSupplier(()=>new Promise<string>(resolve=>{resolveToken=resolve}));
  const spy=vi.fn();vi.stubGlobal("fetch",spy);
  const result=liveProvider.generate(mockRequest);
  configureAiSessionTokenSupplier(null);
  resolveToken("mock-user-session-token-for-tests-only");
  await expect(result).rejects.toThrow(ProviderNotConfiguredError);
  expect(spy).not.toHaveBeenCalled();
 });
 it("discards an in-flight response when the account session changes",async()=>{
  let markStarted:()=>void=()=>{};
  let resolveFetch:(response:Response)=>void=()=>{};
  const started=new Promise<void>(resolve=>{markStarted=resolve});
  const pendingResponse=new Promise<Response>(resolve=>{resolveFetch=resolve});
  const spy=vi.fn().mockImplementation(()=>{
   markStarted();
   return pendingResponse;
  });
  vi.stubGlobal("fetch",spy);
  const result=liveProvider.generate(mockRequest);
  await started;
  configureAiSessionTokenSupplier(null);
  resolveFetch(new Response(JSON.stringify({content:"stale account response",mode:"live"}),{status:200}));
  await expect(result).rejects.toThrow("Account session changed. Response discarded.");
  expect(spy).toHaveBeenCalledTimes(1);
 });
 it("discards a response body read when the account session changes",async()=>{
  let markBodyRead:()=>void=()=>{};
  const bodyReading=new Promise<void>(resolve=>{markBodyRead=resolve});
  const spy=vi.fn().mockImplementation(()=>{
   const body=new ReadableStream<Uint8Array>({
    pull(){markBodyRead();return new Promise<void>(()=>{});}
   },{highWaterMark:0});
   return Promise.resolve(new Response(body,{status:200,headers:{"Content-Type":"application/json"}}));
  });
  vi.stubGlobal("fetch",spy);
  const result=liveProvider.generate(mockRequest);
  await bodyReading;
  configureAiSessionTokenSupplier(null);
  await expect(result).rejects.toThrow("Request cancelled, timed out or account session changed. Response discarded.");
  expect(spy).toHaveBeenCalledTimes(1);
 });
 it("does not fetch when the caller signal is already aborted",async()=>{
  const controller=new AbortController();controller.abort();
  const spy=vi.fn();vi.stubGlobal("fetch",spy);
  await expect(liveProvider.generate({...mockRequest,signal:controller.signal})).rejects.toThrow("Request cancelled.");
  expect(spy).not.toHaveBeenCalled();
 });
 it("aborts an in-flight fetch when the caller cancels",async()=>{
  let markStarted:()=>void=()=>{};
  const started=new Promise<void>(resolve=>{markStarted=resolve});
  const spy=vi.fn((_url:string,opts:RequestInit)=>new Promise<Response>((_resolve,reject)=>{
   markStarted();
   opts.signal?.addEventListener("abort",()=>reject(new DOMException("Aborted","AbortError")),{once:true});
  }));
  vi.stubGlobal("fetch",spy);
  const controller=new AbortController();
  const result=liveProvider.generate({...mockRequest,signal:controller.signal});
  await started;
  controller.abort();
  await expect(result).rejects.toThrow("Request cancelled or session changed.");
  expect(spy).toHaveBeenCalledTimes(1);
 });
 it("never follows redirects or sends ambient cookies",async()=>{
  const spy=vi.fn().mockResolvedValue(new Response(JSON.stringify({content:"ok",mode:"live"})));
  vi.stubGlobal("fetch",spy);
  await liveProvider.generate(mockRequest);
  expect(spy.mock.calls[0][1]).toMatchObject({redirect:"error",credentials:"omit",cache:"no-store"});
 });
 it.each(["null","[]","42"])("rejects malformed successful JSON %s",async(body)=>{
  mockFetch(new Response(body,{status:200}));
  await expect(liveProvider.generate(mockRequest)).rejects.toThrow(ProviderUnavailableError);
 });
});
