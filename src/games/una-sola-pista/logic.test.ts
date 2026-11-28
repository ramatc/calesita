import { describe, expect, it } from "vitest";

import { RULES, SECRET_WORDS } from "@/content/una-sola-pista";
import { createPlayers } from "@/games/players";
import {
  areSameClue,
  createSession,
  getCluesPerWriter,
  getScoreMessage,
  getSurvivingClues,
  getWord,
  getWriters,
  isSession,
  isValidClue,
  reduceSession,
  type Action,
  type Session,
} from "@/games/una-sola-pista/logic";

const run = (session: Session, ...actions: Action[]) => actions.reduce(reduceSession, session);

function game(session: Session) {
  if (!session.game) throw new Error("expected a game");
  return session.game;
}

function started(count = 4) {
  return reduceSession(createSession(), { type: "start", players: createPlayers(count), cards: 8 });
}

/** Every writer gives the clues in order, which opens the review. */
function written(session: Session, clues: string[][]) {
  let next = run(session, { type: "begin-clues" });
  for (const texts of clues) {
    next = run(next, { type: "show-word" }, { type: "submit-clues", texts }, { type: "pass-device" });
  }
  return next;
}

describe("Una sola pista content", () => {
  it("has 120 unique words and six rules", () => {
    expect(SECRET_WORDS).toHaveLength(120);
    expect(new Set(SECRET_WORDS.map((word) => word.text)).size).toBe(120);
    expect(RULES).toHaveLength(6);
  });
});

describe("Una sola pista clues", () => {
  it("matches clues ignoring case, accents, spaces and plurals", () => {
    expect(areSameClue("Mate", "mates")).toBe(true);
    expect(areSameClue("León", "leones")).toBe(true);
    expect(areSameClue("Café", "cafe")).toBe(true);
    expect(areSameClue("perro", "perrito")).toBe(false);
  });

  it("accepts one word that is not the secret word", () => {
    expect(isValidClue("verde", "Mate")).toBe(true);
    expect(isValidClue("dos palabras", "Mate")).toBe(false);
    expect(isValidClue("  ", "Mate")).toBe(false);
    expect(isValidClue("mates", "Mate")).toBe(false);
  });

  it("asks two clues per writer with three players", () => {
    expect(getCluesPerWriter(3)).toBe(2);
    expect(getCluesPerWriter(4)).toBe(1);
  });
});

describe("Una sola pista", () => {
  it("lets everyone but the guesser write, then removes duplicates", () => {
    const session = started();
    expect(getWriters(game(session))).toHaveLength(3);
    const review = written(session, [["verde"], ["Verdes"], ["yerba"]]);
    const current = game(review);
    expect(current.phase).toBe("review");
    expect(getSurvivingClues(current).map((clue) => clue.text)).toEqual(["yerba"]);
  });

  it("lets the reviewer strike similar clues by hand", () => {
    const review = written(started(), [["perro"], ["perrito"], ["hueso"]]);
    const struck = run(review, { type: "toggle-strike", index: 1 });
    expect(getSurvivingClues(game(struck)).map((clue) => clue.text)).toEqual(["perro", "hueso"]);
  });

  it("rejects a clue that is the secret word", () => {
    const session = run(started(), { type: "begin-clues" }, { type: "show-word" });
    const word = getWord(game(session));
    expect(game(run(session, { type: "submit-clues", texts: [word] })).clues).toHaveLength(0);
  });

  it("scores a right guess, loses a card on a pass and two on a wrong guess", () => {
    const guessing = run(written(started(), [["a"], ["b"], ["c"]]), { type: "finish-review" });
    const right = game(run(guessing, { type: "judge", outcome: "right" }));
    expect([right.score, right.cardsLeft]).toEqual([1, 7]);
    const pass = game(run(guessing, { type: "judge", outcome: "pass" }));
    expect([pass.score, pass.cardsLeft]).toEqual([0, 7]);
    const wrong = game(run(guessing, { type: "judge", outcome: "wrong" }));
    expect([wrong.score, wrong.cardsLeft]).toEqual([0, 6]);
  });

  it("rotates the guesser on the next card", () => {
    const guessing = run(written(started(), [["a"], ["b"], ["c"]]), { type: "finish-review" });
    const next = game(run(guessing, { type: "judge", outcome: "right" }, { type: "next-card" }));
    expect(next.turn).toBe(1);
    expect(next.phase).toBe("handoff");
  });

  it("picks the message for the score, scaled to the deck size", () => {
    expect(getScoreMessage(13, 13)).toBe("Puntaje perfecto. Leyendas de la juntada.");
    expect(getScoreMessage(8, 8)).toBe("Puntaje perfecto. Leyendas de la juntada.");
    expect(getScoreMessage(0, 13)).toBe("¿Se conocen de antes?");
  });

  it("validates what it stores", () => {
    expect(isSession(written(started(), [["a"], ["b"], ["c"]]))).toBe(true);
    expect(isSession({ deck: createSession().deck, game: { players: [] } })).toBe(false);
  });
});
