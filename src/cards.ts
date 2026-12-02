import type { Card, Rank, Suit } from "./types";

export const SUITS: Suit[] = ["s", "h", "d", "c"];
export const RANKS: Rank[] = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];

const SUIT_SYMBOLS: Record<Suit, string> = {
  s: "♠",
  h: "♥",
  d: "♦",
  c: "♣",
};

const RANK_LABELS: Record<Rank, string> = {
  14: "A",
  13: "K",
  12: "Q",
  11: "J",
  10: "10",
  9: "9",
  8: "8",
  7: "7",
  6: "6",
  5: "5",
  4: "4",
  3: "3",
  2: "2",
};

export function createDeck(): Card[] {
  return SUITS.flatMap((suit) => RANKS.map((rank) => ({ rank, suit })));
}

export function cardKey(card: Card): string {
  return `${card.rank}${card.suit}`;
}

export function suitSymbol(suit: Suit): string {
  return SUIT_SYMBOLS[suit];
}

export function rankLabel(rank: Rank): string {
  return RANK_LABELS[rank];
}

export function isRedSuit(suit: Suit): boolean {
  return suit === "h" || suit === "d";
}

export function cardLabel(card: Card): string {
  return `${RANK_LABELS[card.rank]}${SUIT_SYMBOLS[card.suit]}`;
}

export function parseCardKey(value: string): Card | null {
  if (!value) {
    return null;
  }

  const suit = value.slice(-1) as Suit;
  const rank = Number(value.slice(0, -1)) as Rank;

  if (!SUITS.includes(suit) || !RANKS.includes(rank)) {
    return null;
  }

  return { rank, suit };
}

export function uniqCards(cards: Card[]): boolean {
  return new Set(cards.map(cardKey)).size === cards.length;
}

export function phaseLabel(communityCount: number): string {
  if (communityCount === 0) {
    return "Preflop";
  }
  if (communityCount === 3) {
    return "Flop";
  }
  if (communityCount === 4) {
    return "Turn";
  }
  if (communityCount === 5) {
    return "River";
  }
  return "En curso";
}
