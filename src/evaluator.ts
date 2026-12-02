import type { Card, HandValue } from "./types";

function sortDesc(values: number[]): number[] {
  return [...values].sort((a, b) => b - a);
}

function getStraightHigh(sortedUniqueRanks: number[]): number | null {
  const ranks = [...sortedUniqueRanks];
  if (ranks.includes(14)) {
    ranks.push(1);
  }

  let streak = 1;
  for (let index = 0; index < ranks.length - 1; index += 1) {
    if (ranks[index] - 1 === ranks[index + 1]) {
      streak += 1;
      if (streak >= 5) {
        return ranks[index - 3];
      }
    } else {
      streak = 1;
    }
  }

  return null;
}

export function evaluateFiveCardHand(cards: Card[]): HandValue {
  const ranks = sortDesc(cards.map((card) => card.rank));
  const suits = cards.map((card) => card.suit);
  const rankCounts = new Map<number, number>();

  for (const rank of ranks) {
    rankCounts.set(rank, (rankCounts.get(rank) ?? 0) + 1);
  }

  const groups = [...rankCounts.entries()].sort((a, b) => {
    if (b[1] !== a[1]) {
      return b[1] - a[1];
    }
    return b[0] - a[0];
  });

  const isFlush = suits.every((suit) => suit === suits[0]);
  const straightHigh = getStraightHigh([...new Set(ranks)]);

  if (isFlush && straightHigh) {
    if (straightHigh === 14) {
      return { category: 9, tiebreakers: [14], label: "Escalera real" };
    }
    return {
      category: 8,
      tiebreakers: [straightHigh],
      label: "Escalera de color",
    };
  }

  if (groups[0][1] === 4) {
    return {
      category: 7,
      tiebreakers: [groups[0][0], groups[1][0]],
      label: "Póker",
    };
  }

  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return {
      category: 6,
      tiebreakers: [groups[0][0], groups[1][0]],
      label: "Full house",
    };
  }

  if (isFlush) {
    return { category: 5, tiebreakers: ranks, label: "Color" };
  }

  if (straightHigh) {
    return { category: 4, tiebreakers: [straightHigh], label: "Escalera" };
  }

  if (groups[0][1] === 3) {
    const kickers = groups.slice(1).map(([rank]) => rank).sort((a, b) => b - a);
    return {
      category: 3,
      tiebreakers: [groups[0][0], ...kickers],
      label: "Trío",
    };
  }

  if (groups[0][1] === 2 && groups[1][1] === 2) {
    const pairRanks = [groups[0][0], groups[1][0]].sort((a, b) => b - a);
    const kicker = groups[2][0];
    return {
      category: 2,
      tiebreakers: [...pairRanks, kicker],
      label: "Doble pareja",
    };
  }

  if (groups[0][1] === 2) {
    const kickers = groups.slice(1).map(([rank]) => rank).sort((a, b) => b - a);
    return {
      category: 1,
      tiebreakers: [groups[0][0], ...kickers],
      label: "Pareja",
    };
  }

  return { category: 0, tiebreakers: ranks, label: "Carta alta" };
}

function combinations<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];

  function visit(start: number, current: T[]) {
    if (current.length === size) {
      result.push([...current]);
      return;
    }

    for (let index = start; index < items.length; index += 1) {
      current.push(items[index]);
      visit(index + 1, current);
      current.pop();
    }
  }

  visit(0, []);
  return result;
}

export function compareHands(left: HandValue, right: HandValue): number {
  if (left.category !== right.category) {
    return left.category > right.category ? 1 : -1;
  }

  const maxLength = Math.max(left.tiebreakers.length, right.tiebreakers.length);
  for (let index = 0; index < maxLength; index += 1) {
    const leftValue = left.tiebreakers[index] ?? 0;
    const rightValue = right.tiebreakers[index] ?? 0;
    if (leftValue !== rightValue) {
      return leftValue > rightValue ? 1 : -1;
    }
  }

  return 0;
}

export function bestHand(cards: Card[]): HandValue {
  if (cards.length < 5) {
    throw new Error("Se necesitan al menos 5 cartas para evaluar una mano.");
  }

  const hands = combinations(cards, 5).map(evaluateFiveCardHand);
  return hands.reduce((best, current) =>
    compareHands(current, best) > 0 ? current : best,
  );
}
