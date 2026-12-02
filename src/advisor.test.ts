import { describe, expect, it } from "vitest";
import { getDecisionAdvice } from "./advisor";
import type { EquityResult } from "./types";

function equity(
  win: number,
  tie: number,
  loss: number,
  method: EquityResult["method"],
): EquityResult {
  return {
    win,
    tie,
    loss,
    method,
    iterations: 1000,
  };
}

describe("getDecisionAdvice", () => {
  it("recomienda fold cuando la equity no compensa", () => {
    const advice = getDecisionAdvice({
      equity: equity(0.18, 0.04, 0.78, "monte-carlo"),
      stack: 100,
      potSize: 20,
      callAmount: 20,
    });

    expect(advice?.action).toBe("fold");
  });

  it("recomienda call prudente con margen corto", () => {
    const advice = getDecisionAdvice({
      equity: equity(0.28, 0.06, 0.66, "monte-carlo"),
      stack: 100,
      potSize: 40,
      callAmount: 15,
    });

    expect(advice?.action).toBe("call");
  });

  it("recomienda entrada favorable con ventaja clara", () => {
    const advice = getDecisionAdvice({
      equity: equity(0.58, 0.06, 0.36, "exact-river"),
      stack: 120,
      potSize: 60,
      callAmount: 15,
    });

    expect(advice?.action).toBe("strong-call");
  });

  it("corrige el bote minimo cuando el call supera al bote informado", () => {
    const advice = getDecisionAdvice({
      equity: equity(0.62, 0.04, 0.34, "monte-carlo"),
      stack: 800,
      potSize: 0,
      callAmount: 10,
    });

    expect(advice?.normalizedPotSize).toBe(10);
    expect(advice?.potOdds).toBeCloseTo(0.5, 10);
    expect(advice?.action).not.toBe("fold");
  });

  it("no castiga de forma absurda una buena mano preflop con poco riesgo", () => {
    const advice = getDecisionAdvice({
      equity: equity(0.47, 0.03, 0.5, "monte-carlo"),
      stack: 800,
      potSize: 0,
      callAmount: 10,
      communityCount: 0,
      holeCards: [
        { rank: 14, suit: "h" },
        { rank: 13, suit: "h" },
      ],
    });

    expect(advice?.action).not.toBe("fold");
  });
});
