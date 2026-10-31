import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveChatGateway } from "./chat-gateway";
import { generateLiveWithConfig, ProviderNotConfiguredError, ProviderUnavailableError } from "./live";

const origin = "https://abcdefghijklmnopqrst.supabase.co";
const publishable = "sb_publishable_" + "x".repeat(36);
function fakeJwt(role: string): string {
  return [btoa('{"alg":"HS256","typ":"JWT"}'), btoa(JSON.stringify({ role })), "synthetic-fixture"].join(".");
}
const anon = fakeJwt("anon");
const service = fakeJwt("service_role");
const question = { message: "What is wudu?", history: [] };

afterEach(() => vi.unstubAllGlobals());

describe("v146 React-to-Supabase chat gateway", () => {
  it("retains existing public endpoint with apikey only", () => {
    expect(resolveChatGateway(origin, publishable, undefined)).toEqual({
      path: "/functions/v1/zakaria-ai-chat",
      headers: { apikey: publishable },
    });
  });

  it("uses deployed staging slug and anon JWT bearer only with explicit opt-in", () => {
    expect(resolveChatGateway(origin, anon, "staging-jwt")).toEqual({
      path: "/functions/v1/zakaria-ai-chat-staging",
      headers: { apikey: anon, Authorization: `Bearer ${anon}` },
    });
  });

  it("rejects modern publishable keys at JWT staging before network", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await expect(generateLiveWithConfig(question, origin, publishable, false, "staging-jwt"))
      .rejects.toBeInstanceOf(ProviderNotConfiguredError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects service-role JWT before network", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await expect(generateLiveWithConfig(question, origin, service, false, "staging-jwt"))
      .rejects.toBeInstanceOf(ProviderNotConfiguredError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects unrecognized modes without contacting a server", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await expect(generateLiveWithConfig(question, origin, anon, false, "any-endpoint"))
      .rejects.toBeInstanceOf(ProviderNotConfiguredError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects non-Supabase staging host without forwarding any credentials", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await expect(generateLiveWithConfig(question, "https://private-preview.example", anon, false, "staging-jwt"))
      .rejects.toBeInstanceOf(ProviderNotConfiguredError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends an eligible staging request to only the staging endpoint", async () => {
    const fetchSpy = vi.fn(async () => new Response(null, { status: 401 }));
    vi.stubGlobal("fetch", fetchSpy);
    await expect(generateLiveWithConfig(question, origin, anon, false, "staging-jwt"))
      .rejects.toBeInstanceOf(ProviderUnavailableError);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [endpoint, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    expect(endpoint).toBe(origin + "/functions/v1/zakaria-ai-chat-staging");
    expect(init.headers).toMatchObject({
      apikey: anon, Authorization: `Bearer ${anon}`, "Content-Type": "application/json",
    });
    expect(init.redirect).toBe("error");
    expect(init.credentials).toBe("omit");
    expect(init.cache).toBe("no-store");
  });
});
