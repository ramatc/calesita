import { describe, expect, it } from "vitest";

import { ROUND_CARDS, RULES } from "@/content/tres-rondas";
import { createPlayers } from "@/games/players";
import {
  canPass,
  createSession,
  getCurrentCard,
  getGiver,
  isSession,
  reduceSession,
  type Action,
  type Session,
} from "@/games/tres-rondas/logic";

const run = (session: Session, ...actions: Action[]) => actions.reduce(reduceSession, session);

function game(session: Session) {
  if (!session.game) throw new Error("expected a game");
  return session.game;
}

function started(ownCards = false) {
  return reduceSession(createSession(), {
    type: "start",
    players: createPlayers(4),
    cards: 30,
    seconds: 45,
    ownCards,
  });
}

function hits(count: number, now = 1000): Action[] {
  return Array.from({ length: count }, () => ({ type: "hit", now }));
}

describe("Tres rondas content", () => {
  it("has 90 unique cards and six rules", () => {
    expect(ROUND_CARDS).toHaveLength(90);
    expect(new Set(ROUND_CARDS.map((card) => card.text)).size).toBe(90);
    expect(RULES).toHaveLength(6);
  });
});

describe("Tres rondas", () => {
  it("builds a deck of the chosen size", () => {
    expect(game(started()).cards).toHaveLength(30);
    expect(game(started()).pile).toHaveLength(30);
  });

  it("scores a hit and does not let anyone pass in round 1", () => {
    const acting = run(started(), { type: "begin-turn", now: 0 });
    expect(canPass(game(acting))).toBe(false);
    const card = getCurrentCard(game(acting));
    expect(game(run(acting, { type: "pass", now: 1000 })).pile[0]).toBe(game(acting).pile[0]);
    const hit = game(run(acting, { type: "hit", now: 1000 }));
    expect(hit.teams[0].score).toBe(1);
    expect(hit.pile).toHaveLength(29);
    expect(hit.cards).toContain(card);
  });

  it("ends the turn when time runs out and passes the turn to the other team", () => {
    const acting = run(started(), { type: "begin-turn", now: 0 });
    const over = run(acting, { type: "expire", now: 45_000 });
    expect(game(over).phase).toBe("turn-over");
    const next = game(run(over, { type: "next-turn" }));
    expect(next.turnIndex).toBe(1);
    expect(next.pile).toHaveLength(30);
  });

  it("keeps the giver and the seconds left when a round ends mid-turn, and allows passing after", () => {
    const acting = run(started(), { type: "begin-turn", now: 0 });
    const giver = getGiver(game(acting)).id;
    const roundOver = run(acting, ...hits(30, 10_000));
    expect(game(roundOver).phase).toBe("round-over");
    expect(game(roundOver).timer.remainingMs).toBe(35_000);

    const round2 = run(roundOver, { type: "next-round", now: 20_000 });
    expect(game(round2).round).toBe(2);
    expect(game(round2).pile).toHaveLength(30);
    expect(getGiver(game(round2)).id).toBe(giver);
    expect(game(round2).timer.deadlineMs).toBe(55_000);
    expect(canPass(game(round2))).toBe(true);
    const passed = game(run(round2, { type: "pass", now: 21_000 }));
    expect(passed.pile.at(-1)).toBe(game(round2).pile[0]);
  });

  it("finishes after round 3", () => {
    let session = run(started(), { type: "begin-turn", now: 0 }, ...hits(30));
    session = run(session, { type: "next-round", now: 1000 }, ...hits(30));
    session = run(session, { type: "next-round", now: 1000 }, ...hits(30));
    expect(game(session).phase).toBe("finished");
    expect(game(session).teams[0].score).toBe(90);
  });

  it("adds three own cards per player before playing", () => {
    let session = started(true);
    expect(game(session).phase).toBe("own-cards");
    for (let index = 0; index < 4; index += 1) {
      session = run(
        session,
        { type: "show-own" },
        { type: "submit-own", texts: [`a${index}`, `b${index}`, `c${index}`] },
        { type: "pass-own" },
      );
    }
    expect(game(session).phase).toBe("handoff");
    expect(game(session).cards).toHaveLength(42);
    expect(game(session).pile).toHaveLength(42);
  });

  it("validates what it stores", () => {
    expect(isSession(run(started(), { type: "begin-turn", now: 0 }))).toBe(true);
    expect(isSession({ deck: createSession().deck, game: { players: [] } })).toBe(false);
  });
});
