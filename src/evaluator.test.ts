import { describe, expect, it } from "vitest";
import { bestHand, compareHands, evaluateFiveCardHand } from "./evaluator";
import type { Card } from "./types";

function card(rank: Card["rank"], suit: Card["suit"]): Card {
  return { rank, suit };
}

describe("evaluateFiveCardHand", () => {
  it("detecta escalera real", () => {
    const hand = evaluateFiveCardHand([
      card(14, "s"),
      card(13, "s"),
      card(12, "s"),
      card(11, "s"),
      card(10, "s"),
    ]);

    expect(hand.label).toBe("Escalera real");
    expect(hand.category).toBe(9);
  });

  it("detecta full house", () => {
    const hand = evaluateFiveCardHand([
      card(14, "s"),
      card(14, "h"),
      card(14, "d"),
      card(13, "c"),
      card(13, "s"),
    ]);

    expect(hand.label).toBe("Full house");
    expect(hand.category).toBe(6);
  });
});

describe("bestHand", () => {
  it("elige la mejor combinacion de siete cartas", () => {
    const hand = bestHand([
      card(14, "s"),
      card(14, "h"),
      card(14, "d"),
      card(13, "c"),
      card(13, "s"),
      card(2, "c"),
      card(9, "h"),
    ]);

    expect(hand.label).toBe("Full house");
    expect(hand.tiebreakers).toEqual([14, 13]);
  });
});

describe("compareHands", () => {
  it("considera una pareja mejor que carta alta", () => {
    const pair = evaluateFiveCardHand([
      card(14, "s"),
      card(14, "h"),
      card(9, "d"),
      card(6, "c"),
      card(3, "s"),
    ]);
    const highCard = evaluateFiveCardHand([
      card(13, "s"),
      card(11, "h"),
      card(9, "c"),
      card(6, "d"),
      card(3, "h"),
    ]);

    expect(compareHands(pair, highCard)).toBe(1);
  });
});
