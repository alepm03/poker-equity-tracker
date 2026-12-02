import { bestHand, compareHands } from "./evaluator";
import { cardKey, createDeck } from "./cards";
import type { Card, EquityResult } from "./types";

function drawRandomCards(deck: Card[], count: number): Card[] {
  const clone = [...deck];
  for (let index = clone.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [clone[index], clone[randomIndex]] = [clone[randomIndex], clone[index]];
  }
  return clone.slice(0, count);
}

function pairCombinations(cards: Card[]): [Card, Card][] {
  const result: [Card, Card][] = [];
  for (let first = 0; first < cards.length - 1; first += 1) {
    for (let second = first + 1; second < cards.length; second += 1) {
      result.push([cards[first], cards[second]]);
    }
  }
  return result;
}

function calculateRiverEquityExact(
  holeCards: Card[],
  communityCards: Card[],
  totalPlayers: number,
): EquityResult | null {
  const opponents = totalPlayers - 1;
  if (communityCards.length !== 5 || opponents < 1 || opponents > 2) {
    return null;
  }

  const used = new Set([...holeCards, ...communityCards].map(cardKey));
  const deck = createDeck().filter((card) => !used.has(cardKey(card)));
  const heroValue = bestHand([...holeCards, ...communityCards]);

  let wins = 0;
  let ties = 0;
  let losses = 0;
  let outcomes = 0;

  const opponentPairs = pairCombinations(deck);

  if (opponents === 1) {
    for (const [cardA, cardB] of opponentPairs) {
      const comparison = compareHands(
        heroValue,
        bestHand([cardA, cardB, ...communityCards]),
      );
      outcomes += 1;
      if (comparison > 0) {
        wins += 1;
      } else if (comparison === 0) {
        ties += 1;
      } else {
        losses += 1;
      }
    }
  } else {
    for (let leftIndex = 0; leftIndex < opponentPairs.length - 1; leftIndex += 1) {
      const leftPair = opponentPairs[leftIndex];
      const leftKeys = new Set(leftPair.map(cardKey));
      const leftValue = bestHand([...leftPair, ...communityCards]);

      for (
        let rightIndex = leftIndex + 1;
        rightIndex < opponentPairs.length;
        rightIndex += 1
      ) {
        const rightPair = opponentPairs[rightIndex];
        if (leftKeys.has(cardKey(rightPair[0])) || leftKeys.has(cardKey(rightPair[1]))) {
          continue;
        }

        const rightValue = bestHand([...rightPair, ...communityCards]);
        const leftComparison = compareHands(heroValue, leftValue);
        const rightComparison = compareHands(heroValue, rightValue);

        outcomes += 1;
        if (leftComparison > 0 && rightComparison > 0) {
          wins += 1;
        } else if (leftComparison >= 0 && rightComparison >= 0) {
          ties += 1;
        } else {
          losses += 1;
        }
      }
    }
  }

  return {
    win: wins / outcomes,
    tie: ties / outcomes,
    loss: losses / outcomes,
    iterations: outcomes,
    method: "exact-river",
  };
}

export function simulateEquity(
  holeCards: Card[],
  communityCards: Card[],
  totalPlayers: number,
  iterations: number,
): EquityResult {
  if (holeCards.length !== 2) {
    throw new Error("Debes indicar exactamente 2 cartas propias.");
  }

  if (totalPlayers < 2) {
    throw new Error("Debe haber al menos 2 jugadores.");
  }

  const exactRiverResult = calculateRiverEquityExact(
    holeCards,
    communityCards,
    totalPlayers,
  );
  if (exactRiverResult) {
    return exactRiverResult;
  }

  const used = new Set([...holeCards, ...communityCards].map(cardKey));
  const deck = createDeck().filter((card) => !used.has(cardKey(card)));
  const opponents = totalPlayers - 1;

  let wins = 0;
  let ties = 0;

  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const missingCommunity = 5 - communityCards.length;
    const cardsNeeded = missingCommunity + opponents * 2;
    const sample = drawRandomCards(deck, cardsNeeded);

    const board = [...communityCards, ...sample.slice(0, missingCommunity)];
    const heroValue = bestHand([...holeCards, ...board]);

    let offset = missingCommunity;
    let bestComparison = 1;
    let tieDetected = false;

    for (let opponentIndex = 0; opponentIndex < opponents; opponentIndex += 1) {
      const opponentCards = sample.slice(offset, offset + 2);
      offset += 2;
      const opponentValue = bestHand([...opponentCards, ...board]);
      const comparison = compareHands(heroValue, opponentValue);

      if (comparison < 0) {
        bestComparison = -1;
        tieDetected = false;
        break;
      }

      if (comparison === 0) {
        bestComparison = 0;
        tieDetected = true;
      }
    }

    if (bestComparison > 0) {
      wins += 1;
    } else if (tieDetected) {
      ties += 1;
    }
  }

  const losses = iterations - wins - ties;

  return {
    win: wins / iterations,
    tie: ties / iterations,
    loss: losses / iterations,
    iterations,
    method: "monte-carlo",
  };
}
