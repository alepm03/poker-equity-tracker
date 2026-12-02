import { describe, expect, it } from "vitest";
import { simulateEquity } from "./equity";
import type { Card } from "./types";

function card(rank: Card["rank"], suit: Card["suit"]): Card {
  return { rank, suit };
}

describe("simulateEquity", () => {
  it("usa calculo exacto en river para un rival", () => {
    const result = simulateEquity(
      [card(14, "s"), card(14, "h")],
      [card(2, "s"), card(7, "h"), card(9, "d"), card(11, "c"), card(13, "s")],
      2,
      5000,
    );

    expect(result.method).toBe("exact-river");
    expect(result.iterations).toBeGreaterThan(0);
    expect(result.win + result.tie + result.loss).toBeCloseTo(1, 10);
  });

  it("usa monte carlo antes del river", () => {
    const result = simulateEquity(
      [card(14, "s"), card(14, "h")],
      [card(2, "s"), card(7, "h"), card(9, "d")],
      4,
      1000,
    );

    expect(result.method).toBe("monte-carlo");
    expect(result.iterations).toBe(1000);
    expect(result.win + result.tie + result.loss).toBeCloseTo(1, 10);
  });
});
