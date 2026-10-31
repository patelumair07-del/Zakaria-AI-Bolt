import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  liveProvider,
  ProviderNotConfiguredError,
} from "../live";
import type { AiProviderRequest } from "../types";

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "sb_publishable_synthetic_v133_public_only");
});

afterEach(() => {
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
            sourceUrl: "https://api.alquran.cloud/v1/ayah/2:255/en.sahih",
            sourceKind: "quran-translation",
            language: "English",
            retrievalProvider: "alquran.cloud",
            verificationScope: "retrieval-only",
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
    expect(result.source?.sourceUrl).toBe("https://api.alquran.cloud/v1/ayah/2:255/en.sahih");
    expect(result.source?.sourceKind).toBe("quran-translation");
    expect(result.source?.language).toBe("English");
    expect(result.source?.retrievalProvider).toBe("alquran.cloud");
    expect(result.source?.verificationScope).toBe("retrieval-only");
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
