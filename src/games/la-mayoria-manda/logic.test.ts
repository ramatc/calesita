import { describe, expect, it } from "vitest";

import { RULES, SURVEY_QUESTIONS } from "@/content/la-mayoria-manda";
import {
  createSession,
  getFinalTotal,
  getMultipliers,
  getPot,
  isSession,
  reduceSession,
  type Action,
  type Session,
} from "@/games/la-mayoria-manda/logic";
import { createPlayers } from "@/games/players";

const run = (session: Session, ...actions: Action[]) => actions.reduce(reduceSession, session);

function game(session: Session) {
  if (!session.game) throw new Error("expected a game");
  return session.game;
}

function started() {
  return reduceSession(createSession(), { type: "start", players: createPlayers(4), questions: 4 });
}

function answers(session: Session) {
  return SURVEY_QUESTIONS.find((question) => question.id === game(session).questionIds[game(session).questionIndex])
    ?.answers ?? [];
}

describe("La mayoría manda content", () => {
  it("has 25 questions whose boards add up to 100 or less, and six rules", () => {
    expect(SURVEY_QUESTIONS).toHaveLength(25);
    for (const question of SURVEY_QUESTIONS) {
      expect(question.answers.reduce((sum, answer) => sum + answer.points, 0)).toBeLessThanOrEqual(100);
    }
    expect(RULES).toHaveLength(6);
  });
});

describe("La mayoría manda", () => {
  it("doubles the middle questions and triples the last", () => {
    expect(getMultipliers(6)).toEqual([1, 1, 1, 2, 2, 3]);
    expect(getMultipliers(4)).toEqual([1, 1, 2, 3]);
  });

  it("gives the whole board to the playing team when it reveals every answer", () => {
    let session = run(started(), { type: "choose-team", teamIndex: 0 });
    const board = answers(session);
    const total = board.reduce((sum, answer) => sum + answer.points, 0);
    session = run(session, ...board.map((_, answerIndex): Action => ({ type: "reveal", answerIndex })));
    expect(game(session).phase).toBe("question-over");
    expect(game(session).teams[0].score).toBe(total);
  });

  it("opens a steal after three strikes, and gives the pot to the rival if it steals", () => {
    let session = run(started(), { type: "choose-team", teamIndex: 0 }, { type: "reveal", answerIndex: 0 });
    session = run(session, { type: "strike" }, { type: "strike" }, { type: "strike" });
    expect(game(session).phase).toBe("steal");
    const board = answers(session);
    const stolen = run(session, { type: "steal", answerIndex: 1 });
    expect(game(stolen).teams[1].score).toBe(board[0].points + board[1].points);
    const failed = run(session, { type: "steal", answerIndex: null });
    expect(game(failed).teams[0].score).toBe(board[0].points);
  });

  it("multiplies the pot of later questions", () => {
    let session = started();
    for (let index = 0; index < 3; index += 1) {
      session = run(session, { type: "choose-team", teamIndex: 1 }, { type: "strike" }, { type: "strike" }, { type: "strike" }, { type: "steal", answerIndex: null }, { type: "next-question" });
    }
    session = run(session, { type: "reveal", answerIndex: 0 });
    expect(getPot(game(session))).toBe(answers(session)[0].points * 3);
  });

  it("plays a final round for the leading team after the last question", () => {
    let session = started();
    for (let index = 0; index < 4; index += 1) {
      session = run(session, { type: "reveal", answerIndex: 0 }, { type: "choose-team", teamIndex: 0 }, { type: "strike" }, { type: "strike" }, { type: "strike" }, { type: "steal", answerIndex: null }, { type: "next-question" });
    }
    expect(game(session).phase).toBe("final-intro");
    session = run(session, { type: "begin-final", now: 0 });
    for (let index = 0; index < 5; index += 1) session = run(session, { type: "final-answer", answerIndex: 0, now: 1000 });
    expect(game(session).phase).toBe("final-switch");

    session = run(session, { type: "begin-final", now: 2000 });
    const repeated = run(session, { type: "final-answer", answerIndex: 0, now: 3000 });
    expect(game(repeated).finalAnswers[1]).toHaveLength(0);
    session = run(session, { type: "final-expire", now: 2000 + 25_000 });
    expect(game(session).phase).toBe("finished");
    expect(getFinalTotal(game(session))).toBeGreaterThan(0);
  });

  it("validates what it stores", () => {
    expect(isSession(started())).toBe(true);
    expect(isSession({ deck: createSession().deck, game: { players: [] } })).toBe(false);
  });
});
