import { describe, expect, it } from "vitest";

import { getSyllableIds, RULES, SYLLABLES } from "@/content/silaba-bomba";
import { createPlayers } from "@/games/players";
import {
  createSession,
  drawFuseMs,
  getWinner,
  isSession,
  pickPosition,
  reduceSession,
  type Action,
  type Level,
  type LivesOption,
  type Session,
} from "@/games/silaba-bomba/logic";

const run = (session: Session, ...actions: Action[]) => actions.reduce(reduceSession, session);

function game(session: Session) {
  if (!session.game) throw new Error("expected a game");
  return session.game;
}

function started(lives: LivesOption = 1, level: Level = "hard") {
  return reduceSession(createSession(), { type: "start", players: createPlayers(3), lives, level });
}

const EXPLODED: Action[] = [
  { type: "light", now: 0 },
  { type: "explode", now: 100_000 },
];

describe("Sílaba bomba content", () => {
  it("has 120 unique syllables split by position and six rules", () => {
    expect(SYLLABLES).toHaveLength(120);
    expect(new Set(SYLLABLES.map((syllable) => syllable.id)).size).toBe(120);
    expect(getSyllableIds("start")).toHaveLength(50);
    expect(getSyllableIds("middle")).toHaveLength(30);
    expect(getSyllableIds("end")).toHaveLength(40);
    expect(RULES).toHaveLength(6);
  });
});

describe("Sílaba bomba", () => {
  it("draws the fuse between 20 and 90 seconds", () => {
    expect(drawFuseMs(() => 0)).toBe(20_000);
    expect(drawFuseMs(() => 0.9999)).toBe(90_000);
  });

  it("uses only the positions the level allows, weighted toward the start", () => {
    expect(pickPosition("easy", () => 0.99)).toBe("start");
    expect(pickPosition("medium", () => 0.99)).toBe("end");
    expect(pickPosition("hard", () => 0.49)).toBe("start");
    expect(pickPosition("hard", () => 0.6)).toBe("middle");
    expect(pickPosition("hard", () => 0.9)).toBe("end");
  });

  it("explodes only at the hidden deadline", () => {
    const lit = run(started(), { type: "light", now: 0, random: () => 0 });
    expect(game(lit).explodesAtMs).toBe(20_000);
    expect(game(run(lit, { type: "explode", now: 19_999 })).phase).toBe("burning");
    expect(game(run(lit, { type: "explode", now: 20_000 })).phase).toBe("exploded");
  });

  it("takes one life from whoever had the bomb and brings a new syllable", () => {
    const lost = run(started(3), ...EXPLODED, { type: "lose-life", playerId: "player-2" });
    expect(game(lost).players[1].lives).toBe(2);
    expect(game(run(lost, { type: "lose-life", playerId: "player-2" })).players[1].lives).toBe(2);
    const next = run(lost, { type: "next-round" });
    expect(game(next).phase).toBe("ready");
    expect(game(next).rounds).toBe(2);
  });

  it("ends when only one player has lives", () => {
    let session = started(1);
    for (const playerId of ["player-1", "player-2"]) {
      session = run(session, ...EXPLODED, { type: "lose-life", playerId }, { type: "next-round" });
    }
    expect(game(session).phase).toBe("finished");
    expect(getWinner(game(session))?.id).toBe("player-3");
  });

  it("validates what it stores", () => {
    expect(isSession(run(started(), { type: "light", now: 0 }))).toBe(true);
    expect(isSession({ decks: {}, game: null })).toBe(false);
  });
});
