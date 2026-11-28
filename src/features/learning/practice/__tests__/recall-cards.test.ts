import { describe, expect, it } from "vitest";
import { buildRecallDeck } from "../recall-cards";

describe("user-supplied recall decks", () => {
  it("keeps the learner's source text and provenance", () => {
    const deck = buildRecallDeck("First point.\nSecond point.", "Hifz review");
    expect(deck.title).toBe("Hifz review");
    expect(deck.cards).toHaveLength(2);
    expect(deck.cards[0]).toMatchObject({ sourceText: "First point.", provenance: "user_supplied" });
  });
  it("rejects empty or oversized notes", () => {
    expect(() => buildRecallDeck(" ")).toThrow();
    expect(() => buildRecallDeck("x".repeat(6001))).toThrow();
  });
});
