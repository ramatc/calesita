import { describe, expect, it } from "vitest";

import { RULES, SPECTRUMS } from "@/content/misma-onda";
import {
  COOP_ROUNDS,
  createSession,
  getPsychic,
  isSession,
  reduceSession,
  scoreBet,
  scoreGuess,
  type Action,
  type Mode,
  type Session,
} from "@/games/misma-onda/logic";
import { createPlayers } from "@/games/players";
import type { RandomSource } from "@/lib/random";

const run = (session: Session, ...actions: Action[]) => actions.reduce(reduceSession, session);

function game(session: Session) {
  if (!session.game) throw new Error("expected a game");
  return session.game;
}

function started(mode: Mode = "teams", count = 4, random: RandomSource = () => 0.5) {
  return reduceSession(createSession(), {
    type: "start",
    players: createPlayers(count),
    mode,
    goal: 7,
    random,
  });
}

function playTeamTurn(session: Session, onTarget = false) {
  const steps: Action[] = [{ type: "show-target" }, { type: "hide-target" }];
  if (onTarget) steps.push({ type: "move-dial", value: game(session).target });
  steps.push({ type: "lock-dial" }, { type: "bet", bet: "left" }, { type: "next-turn" });
  return run(session, ...steps);
}

describe("Misma onda content", () => {
  it("has 60 spectrums and six rules", () => {
    expect(SPECTRUMS).toHaveLength(60);
    expect(RULES).toHaveLength(6);
  });
});

describe("Misma onda scoring", () => {
  it("gives 4, 3 and 2 points by distance, and 0 beyond", () => {
    expect(scoreGuess(50, 54)).toBe(4);
    expect(scoreGuess(50, 59)).toBe(3);
    expect(scoreGuess(50, 64)).toBe(2);
    expect(scoreGuess(50, 65)).toBe(0);
  });

  it("gives the rival 1 point for the right side, unless the team scored 4", () => {
    expect(scoreBet("right", 50, 70)).toBe(1);
    expect(scoreBet("left", 50, 70)).toBe(0);
    expect(scoreBet("right", 50, 52)).toBe(0);
  });
});

describe("Misma onda", () => {
  it("keeps the target between 5 and 95", () => {
    expect(game(started("teams", 4, () => 0)).target).toBe(5);
    expect(game(started("teams", 4, () => 0.9999)).target).toBe(95);
  });

  it("needs four players for teams and two for coop", () => {
    expect(started("teams", 3).game).toBeNull();
    expect(started("coop", 2).game).not.toBeNull();
  });

  it("plays a team turn: psychic, guess, rival bet, reveal", () => {
    const session = started();
    const revealed = run(
      session,
      { type: "show-target" },
      { type: "hide-target" },
      { type: "move-dial", value: game(session).target },
      { type: "lock-dial" },
      { type: "bet", bet: "left" },
    );
    const current = game(revealed);
    expect(current.phase).toBe("reveal");
    expect(current.teams[0].score).toBe(4);
    expect(current.teams[1].score).toBe(0);

    const next = game(run(revealed, { type: "next-turn" }));
    expect(next.turnIndex).toBe(1);
    expect(next.phase).toBe("handoff");
  });

  it("rotates the psychic inside each team", () => {
    const session = started();
    const first = getPsychic(game(session)).id;
    expect(getPsychic(game(playTeamTurn(playTeamTurn(session)))).id).not.toBe(first);
  });

  it("ends when a team reaches the goal", () => {
    let session = started();
    for (let turn = 0; turn < 4 && game(session).phase !== "finished"; turn += 1) {
      session = playTeamTurn(session, true);
    }
    expect(game(session).phase).toBe("finished");
    expect(game(session).teams[0].score).toBeGreaterThanOrEqual(7);
  });

  it("skips the bet in coop and ends after the set rounds", () => {
    let session = started("coop", 3);
    for (let round = 0; round < COOP_ROUNDS; round += 1) {
      session = run(session, { type: "show-target" }, { type: "hide-target" }, { type: "lock-dial" });
      expect(game(session).phase).toBe("reveal");
      session = run(session, { type: "next-turn" });
    }
    expect(game(session).phase).toBe("finished");
  });

  it("validates what it stores", () => {
    expect(isSession(started())).toBe(true);
    expect(isSession({ deck: createSession().deck, game: { mode: "teams" } })).toBe(false);
  });
});
