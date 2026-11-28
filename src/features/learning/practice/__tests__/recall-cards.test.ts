import { describe, expect, it } from "vitest";
import { buildRecallDeck } from "../recall-cards";

describe("user-supplied recall decks", () => {
  it("keeps learner source text and provenance while creating a useful cue", () => {
    const deck = buildRecallDeck("First point about revision.\nSecond point about practice.", "Hifz review");
    expect(deck.title).toBe("Hifz review");
    expect(deck.cards).toHaveLength(2);
    expect(deck.cards[0]).toMatchObject({
      sourceText: "First point about revision.",
      provenance: "user_supplied",
      prompt: expect.stringContaining("First point about revision."),
    });
    expect(deck.cards[1].sourceText).toBe("Second point about practice.");
  });

  it("limits decks to 20 prompts without changing the original note input", () => {
    const notes = Array.from({ length: 24 }, (_, index) => `Point ${index + 1}.`).join("\n");
    const deck = buildRecallDeck(notes);
    expect(deck.cards).toHaveLength(20);
    expect(deck.cards[19].sourceText).toBe("Point 20.");
  });

  it("rejects empty or oversized notes", () => {
    expect(() => buildRecallDeck(" ")).toThrow();
    expect(() => buildRecallDeck("x".repeat(6001))).toThrow();
  });
});
