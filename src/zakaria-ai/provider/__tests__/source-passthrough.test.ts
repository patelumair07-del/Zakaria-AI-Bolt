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
