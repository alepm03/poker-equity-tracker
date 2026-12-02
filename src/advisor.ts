import type { AdviceResult, Card, EquityResult } from "./types";

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function getDecisionAdvice(params: {
  equity: EquityResult | null;
  stack: number;
  potSize: number;
  callAmount: number;
  communityCount?: number;
  holeCards?: Card[];
}): AdviceResult | null {
  const { equity, stack, potSize, callAmount, communityCount = 0, holeCards = [] } = params;

  if (!equity || stack <= 0 || potSize < 0 || callAmount <= 0 || callAmount > stack) {
    return null;
  }

  const effectiveEquity = equity.win + equity.tie * 0.5;
  const normalizedPotSize = Math.max(potSize, callAmount);
  const potOdds = callAmount / (normalizedPotSize + callAmount);
  const edge = effectiveEquity - potOdds;
  const stackRisk = clamp(callAmount / stack, 0, 1);
  const conservativePenalty =
    equity.method === "monte-carlo" ? Math.min(0.015 + stackRisk * 0.02, 0.04) : 0.005;
  const preflopBonus = communityCount === 0 ? getPreflopBonus(holeCards, stackRisk) : 0;
  const adjustedEdge = edge - conservativePenalty + preflopBonus;
  const inferredPot = normalizedPotSize !== potSize;
  const requiredEquity = potOdds + conservativePenalty - preflopBonus;

  if (adjustedEdge < -0.03 || (stackRisk > 0.45 && adjustedEdge < 0.02)) {
    return {
      action: "fold",
      title: "Fold recomendado",
      summary: inferredPot
        ? "He ajustado el bote minimo al tamano del call para evitar unas pot odds irreales. Aun asi, la equity efectiva no compensa o el riesgo sobre tu stack es demasiado alto."
        : "La equity efectiva no compensa el coste del call o el riesgo sobre tu stack es demasiado alto para esta ventaja.",
      effectiveEquity,
      potOdds,
      edge,
      stackRisk,
      normalizedPotSize,
      requiredEquity,
    };
  }

  if (adjustedEdge < 0.04 || stackRisk > 0.3) {
    return {
      action: "call",
      title: "Call prudente",
      summary: inferredPot
        ? "He corregido el bote minimo al nivel del call para que el calculo tenga sentido. La mano parece defendible por pot odds, pero el margen no es amplio."
        : "La mano parece defendible por pot odds, pero el margen no es amplio. Entra solo si quieres una linea conservadora y la lectura de mesa no empeora.",
      effectiveEquity,
      potOdds,
      edge,
      stackRisk,
      normalizedPotSize,
      requiredEquity,
    };
  }

  return {
    action: "strong-call",
    title: "Entrada favorable",
    summary: inferredPot
      ? "He corregido el bote minimo al nivel del call para evitar unas pot odds falsas. Con ese ajuste, la equity efectiva supera claramente las pot odds y la entrada es favorable."
      : "La equity efectiva supera claramente las pot odds del call y el riesgo relativo sobre tu stack es razonable.",
    effectiveEquity,
    potOdds,
    edge,
    stackRisk,
    normalizedPotSize,
    requiredEquity,
  };
}

function getPreflopBonus(holeCards: Card[], stackRisk: number): number {
  if (holeCards.length !== 2) {
    return 0;
  }

  const [left, right] = holeCards;
  const highRank = Math.max(left.rank, right.rank);
  const lowRank = Math.min(left.rank, right.rank);
  const suited = left.suit === right.suit;
  const paired = left.rank === right.rank;
  const gap = highRank - lowRank;
  let bonus = 0;

  if (paired) {
    bonus += highRank >= 11 ? 0.16 : highRank >= 7 ? 0.11 : 0.07;
  }

  if (suited) {
    bonus += 0.03;
  }

  if (gap <= 1 && highRank >= 10) {
    bonus += 0.04;
  } else if (gap <= 2 && highRank >= 11) {
    bonus += 0.025;
  }

  if (highRank === 14 && lowRank >= 10) {
    bonus += 0.06;
  } else if (highRank >= 13 && lowRank >= 11) {
    bonus += 0.04;
  }

  if (stackRisk <= 0.03) {
    bonus += 0.02;
  }

  return clamp(bonus, 0, 0.18);
}
