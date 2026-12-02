export type PlayerId = "hero" | `villain-${number}`;
export type StreetName = "preflop" | "flop" | "turn" | "river";
export type PlayerAction = "call" | "fold" | null;

export interface StreetState {
  name: StreetName;
  callAmount: number;
  actions: Record<PlayerId, PlayerAction>;
}

export interface HandRecord {
  handNumber: number;
  winnerId: PlayerId;
  pot: number;
  heroContribution: number;
  net: number;
  bankrollAfterHand: number;
}

export const STREET_ORDER: StreetName[] = ["preflop", "flop", "turn", "river"];

export function createPlayers(totalPlayers: number): PlayerId[] {
  const villains = Array.from({ length: Math.max(totalPlayers - 1, 0) }, (_, index) =>
    `villain-${index + 1}` as PlayerId,
  );
  return ["hero", ...villains];
}

export function playerLabel(playerId: PlayerId): string {
  return playerId === "hero" ? "Tu" : `Jugador ${playerId.split("-")[1]}`;
}

export function createEmptyHand(players: PlayerId[]): StreetState[] {
  return STREET_ORDER.map((street) => ({
    name: street,
    callAmount: 0,
    actions: Object.fromEntries(players.map((player) => [player, null])) as Record<
      PlayerId,
      PlayerAction
    >,
  }));
}

export function getActivePlayersBeforeStreet(
  streets: StreetState[],
  streetIndex: number,
): PlayerId[] {
  const players = Object.keys(streets[0]?.actions ?? {}) as PlayerId[];
  return players.filter((player) =>
    streets.slice(0, streetIndex).every((street) => street.actions[player] !== "fold"),
  );
}

export function isStreetComplete(streets: StreetState[], streetIndex: number): boolean {
  const activePlayers = getActivePlayersBeforeStreet(streets, streetIndex);
  return activePlayers.every((player) => streets[streetIndex].actions[player] !== null);
}

export function computePot(streets: StreetState[]): number {
  return streets.reduce((pot, street) => {
    const callers = Object.values(street.actions).filter((action) => action === "call").length;
    return pot + callers * street.callAmount;
  }, 0);
}

export function computePotBeforeStreet(streets: StreetState[], streetIndex: number): number {
  return computePot(streets.slice(0, streetIndex));
}

export function computeHeroContribution(streets: StreetState[]): number {
  return streets.reduce((total, street) => {
    return total + (street.actions.hero === "call" ? street.callAmount : 0);
  }, 0);
}

export function getRemainingPlayers(streets: StreetState[]): PlayerId[] {
  const players = Object.keys(streets[0]?.actions ?? {}) as PlayerId[];
  return players.filter((player) => streets.every((street) => street.actions[player] !== "fold"));
}

export function getCurrentActivePlayerCount(streets: StreetState[]): number {
  const firstIncompleteStreet = streets.findIndex((_, index) => !isStreetComplete(streets, index));
  if (firstIncompleteStreet === -1) {
    return getRemainingPlayers(streets).length;
  }
  return getActivePlayersBeforeStreet(streets, firstIncompleteStreet).length;
}

export function hasHandProgress(streets: StreetState[]): boolean {
  return streets.some(
    (street) =>
      street.callAmount > 0 || Object.values(street.actions).some((action) => action !== null),
  );
}
