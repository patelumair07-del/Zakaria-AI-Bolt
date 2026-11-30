import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  liveProvider,
  ProviderNotConfiguredError,
  configureAiSessionTokenSupplier,
} from "../live";
import type { AiProviderRequest } from "../types";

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

function mockFetch(response: Response) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
}

describe("liveProvider — Qur'an source metadata passthrough", () => {
  it("passes source metadata through when edge function returns it", async () => {
    mockFetch(
      new Response(
        JSON.stringify({
          content: "Ayat al-Kursi describes Allah's supreme authority...",
          mode: "live",
          source: {
            reference: "Surah Al-Baqara (2:255)",
            translation: "Saheeh International",
            sourceUrl: "https://quran.com/2:255",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const request: AiProviderRequest = { message: "What does 2:255 say?" };
    const result = await liveProvider.generate(request);

    expect(result.mode).toBe("live");
    expect(result.content).toContain("Ayat al-Kursi");
    expect(result.source).toBeDefined();
    expect(result.source?.reference).toBe("Surah Al-Baqara (2:255)");
    expect(result.source?.translation).toBe("Saheeh International");
    expect(result.source?.sourceUrl).toBe("https://quran.com/2:255");
  });

  it("returns no source when edge function omits it", async () => {
    mockFetch(
      new Response(
        JSON.stringify({
          content: "Muslims pray five times a day.",
          mode: "live",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const request: AiProviderRequest = { message: "How many times do Muslims pray?" };
    const result = await liveProvider.generate(request);

    expect(result.source).toBeUndefined();
  });

  it("returns no source for a not-configured response", async () => {
    mockFetch(
      new Response(
        JSON.stringify({
          content: "Live AI is not configured yet.",
          mode: "not-configured",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const request: AiProviderRequest = { message: "What does 2:255 say?" };
    await expect(liveProvider.generate(request)).rejects.toThrow(ProviderNotConfiguredError);
  });
});

describe("RC35 client-side citation defense",()=>{
 it("rejects a plausible but mismatched reference",async()=>{
  mockFetch(new Response(JSON.stringify({content:"An explanation",mode:"live",source:{reference:"Surah 2:256",translation:"Saheeh International",sourceUrl:"https://quran.com/2:256"}})));
  await expect(liveProvider.generate({message:"Explain 2:255"})).rejects.toThrow(/mismatched source/);
 });
 it("suppresses unsupported specific references even if the server missed them",async()=>{
  mockFetch(new Response(JSON.stringify({content:"The Qur'an in Surah 2:255 says fabricated test text.",mode:"live"})));
  const result=await liveProvider.generate({message:"Explain faith"});
  expect(result.content).not.toContain("fabricated test text");
  expect(result.content).toContain("not able to verify");
 });
 it("suppresses unsupported Hadith collection claims",async()=>{
  mockFetch(new Response(JSON.stringify({content:"Sahih Bukhari narrates fabricated test text.",mode:"live"})));
  const result=await liveProvider.generate({message:"Give a narration"});
  expect(result.content).not.toContain("fabricated test text");
  expect(result.content).toContain("Hadith retrieval is not implemented");
 });
});

describe("RC40 bounded and cancellable live requests",()=>{
 it("does not transmit a cancelled request",async()=>{const fetcher=vi.fn();vi.stubGlobal("fetch",fetcher);const ctrl=new AbortController();ctrl.abort();await expect(liveProvider.generate({message:"test",signal:ctrl.signal})).rejects.toThrow(/cancelled/);expect(fetcher).not.toHaveBeenCalled()});
 it("aborts transport on session change",async()=>{
  let signal:AbortSignal|undefined;vi.stubGlobal("fetch",vi.fn((_url:string,options:RequestInit)=>new Promise((_resolve,reject)=>{signal=options.signal??undefined;signal?.addEventListener("abort",()=>reject(new DOMException("Aborted","AbortError")))})));
  const pending=liveProvider.generate({message:"test"});await vi.waitFor(()=>expect(signal).toBeDefined());configureAiSessionTokenSupplier(null);await expect(pending).rejects.toThrow(/session changed/);expect(signal?.aborted).toBe(true);
 });
 it("rejects oversized response bytes",async()=>{mockFetch(new Response(JSON.stringify({content:"test",mode:"live",padding:"x".repeat(96001)})));await expect(liveProvider.generate({message:"test"})).rejects.toThrow(/invalid response/)});
 it("rejects invalid source metadata even for general content",async()=>{mockFetch(new Response(JSON.stringify({content:"General explanation",mode:"live",source:{reference:"2:255",translation:"test",sourceUrl:"https://example.org"}})));await expect(liveProvider.generate({message:"test"})).rejects.toThrow(/invalid source metadata/)});
 it("excludes demo assistant, loading and error turns from live history",async()=>{
 const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({content:"General explanation",mode:"live"})));vi.stubGlobal("fetch",fetcher);
 const history=[{id:"1",role:"assistant" as const,status:"demo" as const,content:"demo text",timestamp:1},{id:"2",role:"assistant" as const,status:"error" as const,content:"error text",timestamp:1},{id:"3",role:"user" as const,status:"demo" as const,content:"question",timestamp:1},{id:"4",role:"assistant" as const,status:"live" as const,content:"live text",timestamp:1}];
 await liveProvider.generate({message:"test",history});expect(JSON.parse(fetcher.mock.calls[0][1].body).history).toEqual([{role:"user",content:"question"},{role:"assistant",content:"live text"}]);
 });
});

describe("RC42 additional client-only claim checks",()=>{
 it.each(["Surah 1:8 says invented fixture","The Prophet said: \"invented fixture\"","Zakaria AI is officially endorsed by Zakaria Masjid. invented fixture"])("withholds detected claim without repeating it",async(content)=>{
  mockFetch(new Response(JSON.stringify({content,mode:"live"})));const response=await liveProvider.generate({message:"General question"});expect(response.content).not.toContain("invented fixture");expect(response.source).toBeUndefined();
 });
});
