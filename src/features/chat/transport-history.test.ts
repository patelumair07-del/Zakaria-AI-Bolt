import { describe, expect, it } from "vitest";
import { CHAT_HISTORY_TRANSPORT_LIMIT, prepareChatHistoryForTransport, prepareLoadedChatMessages } from "./transport-history";

const time = 1_760_000_000_000;
const user = { id: "q1", role: "user", status: "demo", content: "What is wudu?", timestamp: time };
const assistant = { id: "a1", role: "assistant", status: "live", content: "It is purification before prayer.", timestamp: time + 1 };
const source = {
  reference: "Surah 2:255",
  sourceUrl: "https://api.alquran.cloud/v1/ayah/2:255/en.sahih",
  sourceKind: "quran-translation",
  language: "English",
  translation: "Saheeh International",
  retrievalProvider: "alquran.cloud",
  verificationScope: "retrieval-only",
};

describe("optional provider history transport boundary", () => {
  it("serialises only the latest bounded set of user and assistant turns", () => {
    const history = Array.from({ length: CHAT_HISTORY_TRANSPORT_LIMIT + 3 }, (_, index) => ({
      role: index % 2 === 0 ? "user" : "assistant",
      content: `turn-${index}`,
    }));
    const result = prepareChatHistoryForTransport(history);
    expect(result).toHaveLength(CHAT_HISTORY_TRANSPORT_LIMIT);
    expect(result[0].content).toBe("turn-3");
    expect(result[result.length - 1]?.content).toBe(`turn-${CHAT_HISTORY_TRANSPORT_LIMIT + 2}`);
  });

  it("drops malformed roles, oversized turns, empty content and unknown fields", () => {
    const result = prepareChatHistoryForTransport([
      { role: "system", content: "not an allowed history role" },
      { role: "user", content: "" },
      { role: "assistant", content: "x".repeat(2001) },
      { role: "user", content: "valid", accountId: "private", sourceUrl: "https://example.test" },
    ]);
    expect(result).toEqual([{ role: "user", content: "valid" }]);
  });

  it("does not mutate caller-owned history records", () => {
    const history = [{ role: "user", content: "What is wudu?", extra: { secret: "x" } }];
    const before = structuredClone(history);
    expect(prepareChatHistoryForTransport(history)).toEqual([{ role: "user", content: "What is wudu?" }]);
    expect(history).toEqual(before);
  });

  it("fails closed for non-array history input", () => {
    expect(prepareChatHistoryForTransport(null)).toEqual([]);
    expect(prepareChatHistoryForTransport({ history: [{ role: "user", content: "x" }] })).toEqual([]);
  });
});

describe("restored chat trust boundary", () => {
  it("keeps the supported fields and order of normal user/assistant messages", () => {
    expect(prepareLoadedChatMessages([user, assistant])).toEqual([user, assistant]);
  });

  it("strips unexpected private fields and untrusted metadata recursively", () => {
    const entry = { ...assistant, accountId: "synthetic-private", access_token: "never-display", extra: { secret: "x" } };
    const original = structuredClone(entry);
    expect(prepareLoadedChatMessages([entry])).toEqual([assistant]);
    expect(entry).toEqual(original);
  });

  it("keeps canonical source metadata but drops extra source properties", () => {
    const item = { ...assistant, source: { ...source, privateAccountKey: "secret" } };
    expect(prepareLoadedChatMessages([item])).toEqual([{ ...assistant, source }]);
  });

  it("never labels a restored demo or fixed safety reply as sourced", () => {
    const reply = { ...assistant, status: "demo", source };
    expect(prepareLoadedChatMessages([reply])).toEqual([{ ...assistant, status: "demo" }]);
  });

  it("never carries unsafe source links into the chat view", () => {
    const invalid = { ...assistant, source: { ...source, sourceUrl: "https://evil.example/v1/ayah/2:255/en.sahih" } };
    expect(prepareLoadedChatMessages([invalid])).toEqual([assistant]);
  });

  it("rejects source/label mismatches and forged religious verification fields", () => {
    const forged = { ...assistant, source: { ...source, reference: "Surah 2:256", verificationScope: "scholarly-certified" } };
    expect(prepareLoadedChatMessages([forged])).toEqual([assistant]);
  });

  it("does not attach assistant citations to user turns", () => {
    const forgedUser = { ...user, source, citationSafetyFallback: true, retryable: true };
    expect(prepareLoadedChatMessages([forgedUser])).toEqual([user]);
  });

  it("removes an attached source when an assistant's original citation was blocked", () => {
    const blocked = { ...assistant, citationSafetyFallback: true, source };
    expect(prepareLoadedChatMessages([blocked])).toEqual([{ ...assistant, citationSafetyFallback: true }]);
  });

  it("does not trust a truthy non-boolean citation safety marker", () => {
    const forged = { ...assistant, citationSafetyFallback: "true" };
    expect(prepareLoadedChatMessages([forged])).toEqual([assistant]);
  });

  it("rejects malformed IDs, timestamps, roles, and transient turns", () => {
    const candidates = [
      { ...user, id: "" },
      { ...user, id: "x".repeat(121) },
      { ...user, timestamp: Infinity },
      { ...user, timestamp: "yesterday" },
      { ...user, role: "system" },
      { ...assistant, status: "loading" },
      { ...assistant, status: "error" },
      { ...assistant, content: "" },
    ];
    expect(prepareLoadedChatMessages(candidates)).toEqual([]);
  });

  it("does not truncate oversized messages or pull valid turns from beyond the last 100 candidates", () => {
    expect(prepareLoadedChatMessages([{ ...user, content: "u".repeat(2001) }])).toEqual([]);
    expect(prepareLoadedChatMessages([{ ...assistant, content: "a".repeat(20001) }])).toEqual([]);
    expect(prepareLoadedChatMessages([{ ...assistant, content: "a".repeat(20000) }])).toHaveLength(1);
    const input = [user, ...Array.from({ length: 100 }, () => null)];
    expect(prepareLoadedChatMessages(input)).toEqual([]);
  });

  it("discards non-array or malformed record inputs", () => {
    expect(prepareLoadedChatMessages(null)).toEqual([]);
    expect(prepareLoadedChatMessages({ messages: [user] })).toEqual([]);
    expect(prepareLoadedChatMessages([[user], null, {}, 1, "nope"])).toEqual([]);
  });
});
