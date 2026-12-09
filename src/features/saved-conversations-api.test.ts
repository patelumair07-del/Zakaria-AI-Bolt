import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSavedConversationBackup, deleteSavedConversation, listSavedConversations, parseSavedConversationBackup, saveConversation } from "./saved-conversations-api";
import type { AuthSession } from "./account-api";
import type { ChatMessage } from "./chat/types";

const session: AuthSession = {
  access_token: "access-test",
  refresh_token: "refresh-test",
  expires_at: 1_900_000_000,
  user: { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", email: "person@example.com" },
};
const savedId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const conversation: ChatMessage[] = [
  { id: "u1", role: "user", content: "  How do I learn more about Islam?  ", status: "demo", timestamp: 100 },
  { id: "a1", role: "assistant", content: "Start with reliable sources and a qualified teacher.", status: "live", timestamp: 200 },
];
const row = {
  id: savedId,
  title: "How do I learn more about Islam?",
  messages: conversation.map((message) => ({ ...message, content: message.content.trim() })),
  created_at: "2026-10-23T12:00:00.000Z",
  updated_at: "2026-10-23T12:00:00.000Z",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co/");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "sb_publishable_testpublickey789");
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("saved conversations API", () => {
  it("lists saved chats with the signed-in bearer token and public API key", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([row]));
    await expect(listSavedConversations(session)).resolves.toMatchObject([{ id: savedId, title: row.title }]);
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("saved_conversations?select=id,title,messages,created_at,updated_at&user_id=eq.aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa&order=updated_at.desc&limit=20"),
      expect.objectContaining({ headers: expect.objectContaining({ apikey: "sb_publishable_testpublickey789", Authorization: "Bearer access-test" }) }),
    );
  });

  it("does not send account requests if the caller session was already cancelled", async () => {
    const aborted = new AbortController();
    aborted.abort();
    await expect(listSavedConversations(session, aborted.signal)).rejects.toMatchObject({ name: "AbortError" });
    await expect(saveConversation(session, conversation, aborted.signal)).rejects.toMatchObject({ name: "AbortError" });
    await expect(deleteSavedConversation(session, savedId, aborted.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("passes account-owner cancellation into the actual REST network signal", async () => {
    const caller = new AbortController();
    let provided: AbortSignal | undefined;
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => {
      provided = init.signal ?? undefined;
      return new Promise<Response>(() => {});
    }));
    const pending = listSavedConversations(session, caller.signal);
    expect(provided).toBeInstanceOf(AbortSignal);
    expect(provided?.aborted).toBe(false);
    caller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(provided?.aborted).toBe(true);
  });

  it("prevents credential forwarding and uncontrolled caching for saved chats", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([row]));
    await listSavedConversations(session);
    expect(fetch).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      redirect: "error", cache: "no-store", credentials: "omit", signal: expect.any(AbortSignal),
    }));
  });

  it("fails closed when the client has a secret rather than public Supabase key", async () => {
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "sb_secret_privateonly");
    await expect(listSavedConversations(session)).rejects.toThrow("safely configured");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects oversized saved chat API result sets", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(Array(21).fill(row)));
    await expect(listSavedConversations(session)).rejects.toThrow("invalid");
  });

  it("rejects malformed saved rows rather than loading them into the chat", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([{ ...row, id: "not-a-uuid" }]));
    await expect(listSavedConversations(session)).rejects.toThrow("invalid data");
  });

  it("rejects saved messages with invalid status or oversized content", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([{ ...row, messages: [{ ...row.messages[0], status: "loading" }] }]));
    await expect(listSavedConversations(session)).rejects.toThrow("invalid data");
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([{ ...row, messages: [{ ...row.messages[0], content: "x".repeat(2001) }] }]));
    await expect(listSavedConversations(session)).rejects.toThrow("invalid data");
  });

  it("saves only completed messages and derives a concise title from the first question", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([row]));
    await saveConversation(session, [
      ...conversation,
      { id: "loading", role: "assistant", content: "", status: "loading", timestamp: 300 },
      { id: "error", role: "assistant", content: "Network failed", status: "error", timestamp: 400 },
    ]);
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(String(url)).toContain("saved_conversations?select=");
    const body = JSON.parse(String(init?.body));
    expect(body.user_id).toBe(session.user.id);
    expect(body.title).toBe("How do I learn more about Islam?");
    expect(body.messages).toHaveLength(2);
    expect(body.messages.some((message: { status: string }) => message.status === "loading" || message.status === "error")).toBe(false);
  });

  it("refuses to claim a complete save if a finished AI answer exceeds the archive limit", async () => {
    const overlong: ChatMessage = { id: "long", role: "assistant", content: "A".repeat(2001), status: "live", timestamp: 300 };
    await expect(saveConversation(session, [...conversation, overlong])).rejects.toThrow("Nothing was saved");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("still excludes intentionally transient loading/error messages while saving", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([row]));
    await saveConversation(session, [
      ...conversation,
      { id: "loading", role: "assistant", content: "L".repeat(2001), status: "loading", timestamp: 300 },
      { id: "error", role: "assistant", content: "E".repeat(2001), status: "error", timestamp: 400 },
    ]);
    const requestBody = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    expect(requestBody.messages).toHaveLength(2);
  });

  it("refuses to silently discard older completed turns when an archive exceeds 100 messages", async () => {
    const tooMany = Array.from({ length: 101 }, (_, index): ChatMessage => ({
      id: "turn" + index, role: index % 2 ? "assistant" : "user",
      content: "Completed test turn " + index, status: "live", timestamp: index + 1,
    }));
    await expect(saveConversation(session, tooMany)).rejects.toThrow("Nothing was saved");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not count loading/error placeholders toward the 100 completed-message limit", async () => {
    const exactly100 = Array.from({ length: 100 }, (_, index): ChatMessage => ({
      id: "turn" + index, role: "user", content: "Completed test turn " + index, status: "demo", timestamp: index + 1,
    }));
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([row]));
    await saveConversation(session, [
      ...exactly100,
      { id: "loading", role: "assistant", content: "", status: "loading", timestamp: 300 },
      { id: "error", role: "assistant", content: "Temporary failure", status: "error", timestamp: 301 },
    ]);
    const body = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    expect(body.messages).toHaveLength(100);
  });

  it("refuses to save an empty conversation before making a request", async () => {
    await expect(saveConversation(session, [])).rejects.toThrow("at least one message");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("drops unsafe source URLs from saved messages", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([{
      ...row,
      messages: [
        row.messages[0],
        { ...row.messages[1], source: { reference: "Surah 2:255", translation: "English", sourceUrl: "javascript:alert(1)" } },
      ],
    }]));
    const result = await listSavedConversations(session);
    expect(result[0].messages[1].source).toBeUndefined();
  });

  it("does not rehabilitate non-canonical source URLs after a saved chat is reloaded", async () => {
    const validSource = { reference: "Surah Al-Baqara (2:255)", translation: "Saheeh International", sourceUrl: "https://api.alquran.cloud/v1/ayah/2:255/en.sahih", sourceKind: "quran-translation", language: "English", retrievalProvider: "alquran.cloud", verificationScope: "retrieval-only" };
    for (const sourceUrl of [
      "https://api.alquran.cloud:443/v1/ayah/2:255/en.sahih",
      "https://API.alquran.cloud/v1/ayah/2:255/en.sahih",
      " https://api.alquran.cloud/v1/ayah/2:255/en.sahih",
    ]) {
      vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([{
        ...row,
        messages: [row.messages[0], { ...row.messages[1], source: { ...validSource, sourceUrl } }],
      }]));
      const result = await listSavedConversations(session);
      expect(result[0].messages[1].source).toBeUndefined();
    }
  });

  it("preserves source-validated hadith metadata in saved conversations", async () => {
    const source = { reference: "Sahih al-Bukhari 1", sourceUrl: "https://sunnah.com/bukhari:1", sourceKind: "hadith", retrievalProvider: "sunnah.com", verificationScope: "retrieval-only", hadithGrade: "Source grade — grader" };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([{
      ...row,
      messages: [row.messages[0], { ...row.messages[1], source }],
    }]));
    const result = await listSavedConversations(session);
    expect(result[0].messages[1].source?.sourceKind).toBe("hadith");
    expect(result[0].messages[1].source?.hadithGrade).toBe("Source grade — grader");
  });

  it("drops forged source metadata from a demo/fixed safety reply on database read", async () => {
    const source = { reference: "Surah 2:255", sourceUrl: "https://api.alquran.cloud/v1/ayah/2:255/en.sahih", sourceKind: "quran-translation", language: "English", translation: "Saheeh International", retrievalProvider: "alquran.cloud", verificationScope: "retrieval-only" };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([{ ...row, messages: [
      row.messages[0], { ...row.messages[1], status: "demo", source },
    ] }]));
    const loaded = await listSavedConversations(session);
    expect(loaded[0].messages[1].status).toBe("demo");
    expect(loaded[0].messages[1].source).toBeUndefined();
  });

  it("does not persist fabricated source metadata on demo replies", async () => {
    const source = { reference: "Surah 2:255", sourceUrl: "https://api.alquran.cloud/v1/ayah/2:255/en.sahih", sourceKind: "quran-translation", language: "English", translation: "Saheeh International", retrievalProvider: "alquran.cloud", verificationScope: "retrieval-only" } as const;
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([row]));
    await saveConversation(session, [...conversation, {
      id: "fixed1", role: "assistant", content: "Fixed local safety guidance", status: "demo", timestamp: 300, source,
    }]);
    const serialized = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    expect(serialized.messages).toHaveLength(3);
    expect(serialized.messages[2].source).toBeUndefined();
  });

  it("deletes only a syntactically valid conversation ID with the signed-in token", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await deleteSavedConversation(session, savedId);
    expect(fetch).toHaveBeenCalledWith(
      `https://example.supabase.co/rest/v1/saved_conversations?id=eq.${savedId}&user_id=eq.${session.user.id}`,
      expect.objectContaining({ method: "DELETE", headers: expect.objectContaining({ Authorization: "Bearer access-test", apikey: "sb_publishable_testpublickey789" }) }),
    );
  });


  it("scopes every saved-chat read to the authenticated account owner", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([row]));
    await listSavedConversations(session);
    const [url] = vi.mocked(fetch).mock.calls[0];
    expect(String(url)).toContain(`user_id=eq.${session.user.id}`);
  });

  it("scopes saved-chat deletion to both the row ID and authenticated owner", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await deleteSavedConversation(session, savedId);
    const [url] = vi.mocked(fetch).mock.calls[0];
    expect(String(url)).toBe(`https://example.supabase.co/rest/v1/saved_conversations?id=eq.${savedId}&user_id=eq.${session.user.id}`);
  });

  it("fails safely on an absent session before constructing owner-scoped read URLs", async () => {
    await expect(listSavedConversations(undefined as unknown as AuthSession)).rejects.toThrow("Sign in again");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("fails safely on an absent session before constructing owner-scoped delete URLs", async () => {
    await expect(deleteSavedConversation(undefined as unknown as AuthSession, savedId)).rejects.toThrow("Sign in again");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects malformed IDs before sending a delete request", async () => {
    await expect(deleteSavedConversation(session, "id=eq.*")).rejects.toThrow("Invalid saved conversation ID");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("reports network/API failures without exposing response body contents", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ details: "sensitive backend detail" }, 500));
    await expect(listSavedConversations(session)).rejects.toThrow("Could not load saved conversations");
  });
});


describe("saved conversation backup boundaries", () => {
  it("round-trips a validated private backup without exporting account credentials", () => {
    const backup = createSavedConversationBackup([row], 1_800_000_000_000);
    expect(backup).toContain('"format": "zakaria-ai-saved-conversations"');
    expect(backup).toContain('"version": 1');
    expect(backup).not.toContain(session.access_token);
    expect(backup).not.toContain(session.refresh_token);
    expect(parseSavedConversationBackup(backup)).toEqual([row]);
  });

  it("rejects malformed JSON and unrelated backup formats", () => {
    expect(() => parseSavedConversationBackup("{broken")).toThrow("invalid JSON");
    expect(() => parseSavedConversationBackup(JSON.stringify({
      format: "another-app", version: 1, exportedAt: 1, conversations: [],
    }))).toThrow("format is invalid");
  });

  it("rejects duplicate conversation IDs instead of silently merging records", () => {
    const valid = JSON.parse(createSavedConversationBackup([row], 1_800_000_000_000));
    valid.conversations.push(row);
    expect(() => parseSavedConversationBackup(JSON.stringify(valid))).toThrow("invalid or duplicate");
    expect(() => createSavedConversationBackup([row, row], 1_800_000_000_000)).toThrow("invalid or duplicate");
  });

  it("rejects malformed message data on import", () => {
    const malformed = {
      format: "zakaria-ai-saved-conversations", version: 1, exportedAt: 1,
      conversations: [{ ...row, messages: [{ ...row.messages[0], status: "loading" }] }],
    };
    expect(() => parseSavedConversationBackup(JSON.stringify(malformed))).toThrow("invalid or duplicate");
  });

  it("rejects oversized backups before attempting to parse them", () => {
    expect(() => parseSavedConversationBackup("x".repeat(6_000_001))).toThrow("exceeds the size limit");
  });

  it("enforces the 20-conversation cap on both export and import", () => {
    const twentyOne = Array.from({ length: 21 }, (_, index) => ({
      ...row,
      id: `bbbbbbbb-bbbb-4bbb-8bbb-${String(index).padStart(12, "0")}`,
    }));
    expect(() => createSavedConversationBackup(twentyOne, 1_800_000_000_000)).toThrow("safely");
    const oversized = {
      format: "zakaria-ai-saved-conversations", version: 1,
      exportedAt: 1_800_000_000_000, conversations: twentyOne,
    };
    expect(() => parseSavedConversationBackup(JSON.stringify(oversized))).toThrow("format is invalid");
  });

  it("strips unknown credential-like fields from imported records and messages", () => {
    const payload = JSON.parse(createSavedConversationBackup([row], 1_800_000_000_000));
    payload.access_token = "attacker-access-token";
    payload.refresh_token = "attacker-refresh-token";
    payload.conversations[0].service_role = "attacker-service-role";
    payload.conversations[0].messages[0].authorization = "Bearer attacker-token";
    const imported = parseSavedConversationBackup(JSON.stringify(payload));
    expect(imported).toEqual([row]);
    expect(JSON.stringify(imported)).not.toContain("attacker-");
  });

  it("does not preserve untrusted or non-canonical source metadata from backup imports", () => {
    const payload = JSON.parse(createSavedConversationBackup([row], 1_800_000_000_000));
    payload.conversations[0].messages[1].source = {
      reference: "Surah Al-Baqara (2:255)",
      translation: "Unverified translation",
      sourceUrl: "https://api.alquran.cloud:443/v1/ayah/2:255/en.sahih",
      sourceKind: "quran-translation",
      retrievalProvider: "alquran.cloud",
      verificationScope: "retrieval-only",
    };
    const imported = parseSavedConversationBackup(JSON.stringify(payload));
    expect(imported[0].messages[1].source).toBeUndefined();
  });

  it("rejects unsafe export timestamps and malformed records", () => {
    expect(() => createSavedConversationBackup([row], 0)).toThrow("safely");
    expect(() => createSavedConversationBackup([{ ...row, id: "not-a-uuid" }], 1)).toThrow("invalid or duplicate");
  });
});
