export type Suit = "s" | "h" | "d" | "c";
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  rank: Rank;
  suit: Suit;
}

export interface EquityResult {
  win: number;
  tie: number;
  loss: number;
  iterations: number;
  method: "monte-carlo" | "exact-river";
}

export interface HandValue {
  category: number;
  tiebreakers: number[];
  label: string;
}

export interface AdviceResult {
  action: "fold" | "call" | "strong-call";
  title: string;
  summary: string;
  effectiveEquity: number;
  potOdds: number;
  edge: number;
  stackRisk: number;
  normalizedPotSize: number;
  requiredEquity: number;
}
