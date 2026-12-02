import { describe, expect, it } from "vitest";
import {
  computeHeroContribution,
  computePot,
  createEmptyHand,
  createPlayers,
  getActivePlayersBeforeStreet,
  getRemainingPlayers,
  hasHandProgress,
  isStreetComplete,
} from "./match";

describe("match helpers", () => {
  it("crea jugadores con heroe y rivales", () => {
    expect(createPlayers(4)).toEqual(["hero", "villain-1", "villain-2", "villain-3"]);
  });

  it("elimina jugadores foldeados para calles posteriores", () => {
    const streets = createEmptyHand(createPlayers(4));
    streets[0].callAmount = 10;
    streets[0].actions.hero = "call";
    streets[0].actions["villain-1"] = "fold";
    streets[0].actions["villain-2"] = "call";
    streets[0].actions["villain-3"] = "call";

    expect(isStreetComplete(streets, 0)).toBe(true);
    expect(getActivePlayersBeforeStreet(streets, 1)).toEqual([
      "hero",
      "villain-2",
      "villain-3",
    ]);
  });

  it("calcula bote, contribucion del heroe y jugadores vivos", () => {
    const streets = createEmptyHand(createPlayers(3));
    streets[0].callAmount = 10;
    streets[0].actions.hero = "call";
    streets[0].actions["villain-1"] = "call";
    streets[0].actions["villain-2"] = "fold";

    streets[1].callAmount = 20;
    streets[1].actions.hero = "call";
    streets[1].actions["villain-1"] = "call";

    expect(computePot(streets)).toBe(60);
    expect(computeHeroContribution(streets)).toBe(30);
    expect(getRemainingPlayers(streets)).toEqual(["hero", "villain-1"]);
  });

  it("detecta si una mano ya ha empezado", () => {
    const streets = createEmptyHand(createPlayers(2));
    expect(hasHandProgress(streets)).toBe(false);
    streets[0].callAmount = 10;
    expect(hasHandProgress(streets)).toBe(true);
  });
});
