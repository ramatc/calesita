import { getSurveyQuestion, SURVEY_IDS, type SurveyQuestion } from "@/content/la-mayoria-manda";
import { createDeck, drawCard, isDeck, type Deck } from "@/games/deck";
import { createTeams, getLeaders, isPlayer, isTeam, type Player, type Team } from "@/games/players";
import { shuffle, type RandomSource } from "@/lib/random";
import { createPersistentStore } from "@/lib/storage";
import { createTimer, isTimer, pauseTimer, startTimer, type Timer } from "@/lib/timer";

export const SLUG = "la-mayoria-manda";
export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 16;
export const MAX_STRIKES = 3;
export const FINAL_QUESTIONS = 5;
export const FINAL_SECONDS = [20, 25] as const;
export const FINAL_GOAL = 200;

export const QUESTIONS_OPTIONS = [4, 6, 8] as const;
export const DEFAULT_QUESTIONS: QuestionsOption = 6;

const PHASES = [
  "faceoff",
  "play",
  "steal",
  "question-over",
  "final-intro",
  "final",
  "final-switch",
  "finished",
] as const;

export type QuestionsOption = (typeof QUESTIONS_OPTIONS)[number];
export type Phase = (typeof PHASES)[number];

export type Game = {
  players: Player[];
  teams: Team[];
  questionIds: string[];
  questionIndex: number;
  phase: Phase;
  /** Which answers of the current board are face up. */
  revealed: boolean[];
  strikes: number;
  /** The team answering the current question. */
  playingIndex: 0 | 1 | null;
  /** Who took the last question's points, for the summary. */
  lastWinnerIndex: 0 | 1 | null;
  lastPoints: number;
  finalIds: string[];
  /** 0 or 1: which of the two finalists is answering. */
  finalPlayer: 0 | 1;
  /** One entry per finalist and question: the board answer it matched, or null for none. */
  finalAnswers: (number | null)[][];
  timer: Timer;
};

export type Session = {
  deck: Deck;
  game: Game | null;
};

export type Action =
  | { type: "start"; players: readonly Player[]; teamNames?: readonly string[]; questions: QuestionsOption; random?: RandomSource }
  | { type: "reveal"; answerIndex: number }
  | { type: "choose-team"; teamIndex: 0 | 1 }
  | { type: "strike" }
  | { type: "steal"; answerIndex: number | null }
  | { type: "next-question" }
  | { type: "begin-final"; now: number }
  | { type: "final-answer"; answerIndex: number | null; now: number }
  | { type: "final-expire"; now: number }
  | { type: "pause"; now: number }
  | { type: "resume"; now: number }
  | { type: "end" };

export function createSession(): Session {
  return { deck: createDeck(), game: null };
}

/** Simple first, double in the middle, triple for the last: x1, x1, x1, x2, x2, x3 for six. */
export function getMultipliers(count: number): number[] {
  const doubles = Math.round((count - 1) / 3);
  return Array.from({ length: count }, (_, index) => {
    if (index === count - 1) return 3;
    return index >= count - 1 - doubles ? 2 : 1;
  });
}

export function getMultiplier(game: Game): number {
  return getMultipliers(game.questionIds.length)[game.questionIndex];
}

export function getQuestion(game: Game): SurveyQuestion | undefined {
  return getSurveyQuestion(game.questionIds[game.questionIndex]);
}

/** Points on the table: what is face up, times the question's multiplier. */
export function getPot(game: Game): number {
  const answers = getQuestion(game)?.answers ?? [];
  const raw = answers.reduce((sum, answer, index) => sum + (game.revealed[index] ? answer.points : 0), 0);
  return raw * getMultiplier(game);
}

export function getFinalists(game: Game): Player[] {
  const leaders = getLeaders(game.teams);
  const team = leaders.length === 1 ? leaders[0] : undefined;
  if (!team) return [];
  const members = team.playerIds.flatMap((id) => game.players.filter((player) => player.id === id));
  return members.slice(0, 2);
}

export function getFinalQuestion(game: Game, index: number): SurveyQuestion | undefined {
  return getSurveyQuestion(game.finalIds[index]);
}

/** Which final question the current finalist is on. */
export function getFinalStep(game: Game): number {
  return game.finalAnswers[game.finalPlayer].length;
}

export function getFinalTotal(game: Game): number {
  return game.finalAnswers.reduce(
    (total, answers) =>
      total +
      answers.reduce<number>((sum, answer, index) => {
        if (answer === null) return sum;
        return sum + (getFinalQuestion(game, index)?.answers[answer]?.points ?? 0);
      }, 0),
    0,
  );
}

export function didReachFinalGoal(game: Game): boolean {
  return getFinalTotal(game) >= FINAL_GOAL;
}

function withGame(session: Session, game: Game): Session {
  return { ...session, game };
}

function freshBoard(game: Game, questionIndex: number): Game {
  const question = getSurveyQuestion(game.questionIds[questionIndex]);
  return {
    ...game,
    questionIndex,
    phase: "faceoff",
    revealed: (question?.answers ?? []).map(() => false),
    strikes: 0,
    playingIndex: null,
  };
}

function award(game: Game, teamIndex: 0 | 1): Game {
  const points = getPot(game);
  const teams = game.teams.map((team, index) => (index === teamIndex ? { ...team, score: team.score + points } : team));
  return { ...game, teams, phase: "question-over", lastWinnerIndex: teamIndex, lastPoints: points };
}

function allRevealed(game: Game) {
  return game.revealed.every(Boolean);
}

function reveal(game: Game, answerIndex: number): Game | null {
  if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= game.revealed.length) return null;
  if (game.revealed[answerIndex]) return null;
  return { ...game, revealed: game.revealed.map((value, index) => value || index === answerIndex) };
}

function drawQuestions(deck: Deck, count: number, random?: RandomSource) {
  let current = deck;
  const ids: string[] = [];
  while (ids.length < count) {
    const { deck: next, cardId } = drawCard(current, SURVEY_IDS, random);
    current = next;
    if (!ids.includes(cardId)) ids.push(cardId);
  }
  return { deck: current, ids };
}

function finishFinalist(game: Game): Game {
  if (game.finalPlayer === 0) {
    return { ...game, phase: "final-switch", finalPlayer: 1, timer: createTimer(FINAL_SECONDS[1]) };
  }
  return { ...game, phase: "finished", timer: { ...game.timer, deadlineMs: null } };
}

function reduceFinal(game: Game, action: Action): Game {
  const { deadlineMs } = game.timer;
  const isPaused = deadlineMs === null;
  const isLate = deadlineMs !== null && "now" in action && action.now >= deadlineMs;

  if (isLate || action.type === "final-expire") {
    if (!isLate) return game;
    const answers = [...game.finalAnswers[game.finalPlayer]];
    while (answers.length < FINAL_QUESTIONS) answers.push(null);
    const finalAnswers = game.finalAnswers.map((list, index) => (index === game.finalPlayer ? answers : list));
    return finishFinalist({ ...game, finalAnswers });
  }

  switch (action.type) {
    case "pause":
      return isPaused ? game : { ...game, timer: pauseTimer(game.timer, action.now) };
    case "resume":
      return isPaused ? { ...game, timer: startTimer(game.timer, action.now) } : game;
    case "final-answer": {
      if (isPaused) return game;
      const step = getFinalStep(game);
      const question = getFinalQuestion(game, step);
      const { answerIndex } = action;
      if (answerIndex !== null) {
        if (!question || !Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= question.answers.length) {
          return game;
        }
        // The second finalist cannot repeat what the first one said.
        if (game.finalPlayer === 1 && game.finalAnswers[0][step] === answerIndex) return game;
      }
      const answers = [...game.finalAnswers[game.finalPlayer], answerIndex];
      const finalAnswers = game.finalAnswers.map((list, index) => (index === game.finalPlayer ? answers : list));
      const next = { ...game, finalAnswers };
      return answers.length === FINAL_QUESTIONS ? finishFinalist(next) : next;
    }
    default:
      return game;
  }
}

export function reduceSession(session: Session, action: Action): Session {
  const { game } = session;

  if (action.type === "start") {
    if (game && game.phase !== "finished") return session;
    const count = action.players.length;
    if (count < MIN_PLAYERS || count > MAX_PLAYERS) return session;
    const { deck, ids } = drawQuestions(session.deck, action.questions, action.random);
    const finalIds = shuffle(
      SURVEY_IDS.filter((id) => !ids.includes(id)),
      action.random,
    ).slice(0, FINAL_QUESTIONS);
    const base: Game = {
      players: [...action.players],
      teams: createTeams(action.players, action.teamNames),
      questionIds: ids,
      questionIndex: 0,
      phase: "faceoff",
      revealed: [],
      strikes: 0,
      playingIndex: null,
      lastWinnerIndex: null,
      lastPoints: 0,
      finalIds,
      finalPlayer: 0,
      finalAnswers: [[], []],
      timer: createTimer(FINAL_SECONDS[0]),
    };
    return { deck, game: freshBoard(base, 0) };
  }

  if (!game) return session;
  if (action.type === "end") return { ...session, game: null };

  switch (game.phase) {
    case "faceoff": {
      if (action.type === "reveal") {
        const next = reveal(game, action.answerIndex);
        return next ? withGame(session, next) : session;
      }
      if (action.type !== "choose-team") return session;
      const playing = { ...game, phase: "play" as const, playingIndex: action.teamIndex };
      return withGame(session, allRevealed(playing) ? award(playing, action.teamIndex) : playing);
    }
    case "play": {
      if (game.playingIndex === null) return session;
      if (action.type === "reveal") {
        const next = reveal(game, action.answerIndex);
        if (!next) return session;
        return withGame(session, allRevealed(next) ? award(next, game.playingIndex) : next);
      }
      if (action.type === "strike") {
        const strikes = game.strikes + 1;
        return withGame(session, { ...game, strikes, phase: strikes >= MAX_STRIKES ? "steal" : "play" });
      }
      return session;
    }
    case "steal": {
      if (action.type !== "steal" || game.playingIndex === null) return session;
      const rival = game.playingIndex === 0 ? 1 : 0;
      if (action.answerIndex === null) return withGame(session, award(game, game.playingIndex));
      const next = reveal(game, action.answerIndex);
      return next ? withGame(session, award(next, rival)) : session;
    }
    case "question-over": {
      if (action.type !== "next-question") return session;
      if (game.questionIndex < game.questionIds.length - 1) {
        return withGame(session, freshBoard(game, game.questionIndex + 1));
      }
      const hasFinal = getFinalists(game).length === 2 && game.finalIds.length === FINAL_QUESTIONS;
      return withGame(session, { ...game, phase: hasFinal ? "final-intro" : "finished" });
    }
    case "final-intro":
    case "final-switch":
      if (action.type !== "begin-final") return session;
      return withGame(session, {
        ...game,
        phase: "final",
        timer: startTimer(createTimer(FINAL_SECONDS[game.finalPlayer]), action.now),
      });
    case "final": {
      const next = reduceFinal(game, action);
      return next === game ? session : withGame(session, next);
    }
    case "finished":
      return session;
  }
}

function isGame(value: unknown): value is Game {
  if (typeof value !== "object" || value === null) return false;
  const game = value as Partial<Game>;
  const { players, teams, questionIds, finalIds, finalAnswers, revealed } = game;
  if (!Array.isArray(players) || !players.every(isPlayer)) return false;
  if (!Array.isArray(teams) || teams.length !== 2 || !teams.every(isTeam)) return false;
  const isIds = (list: unknown): list is string[] =>
    Array.isArray(list) && list.every((id) => typeof id === "string" && SURVEY_IDS.includes(id));
  const isSide = (value: unknown) => value === null || value === 0 || value === 1;

  return (
    players.length >= MIN_PLAYERS &&
    players.length <= MAX_PLAYERS &&
    new Set(players.map((player) => player.id)).size === players.length &&
    isIds(questionIds) &&
    QUESTIONS_OPTIONS.some((option) => option === questionIds.length) &&
    isIds(finalIds) &&
    finalIds.length <= FINAL_QUESTIONS &&
    Number.isInteger(game.questionIndex) &&
    (game.questionIndex as number) >= 0 &&
    (game.questionIndex as number) < questionIds.length &&
    PHASES.some((phase) => phase === game.phase) &&
    Array.isArray(revealed) &&
    revealed.every((value) => typeof value === "boolean") &&
    revealed.length === (getSurveyQuestion(questionIds[game.questionIndex as number])?.answers.length ?? -1) &&
    Number.isInteger(game.strikes) &&
    (game.strikes as number) >= 0 &&
    (game.strikes as number) <= MAX_STRIKES &&
    isSide(game.playingIndex) &&
    isSide(game.lastWinnerIndex) &&
    Number.isInteger(game.lastPoints) &&
    (game.finalPlayer === 0 || game.finalPlayer === 1) &&
    Array.isArray(finalAnswers) &&
    finalAnswers.length === 2 &&
    finalAnswers.every(
      (list) =>
        Array.isArray(list) &&
        list.length <= FINAL_QUESTIONS &&
        list.every((answer) => answer === null || Number.isInteger(answer)),
    ) &&
    isTimer(game.timer) &&
    ((game.phase !== "play" && game.phase !== "steal") || game.playingIndex !== null)
  );
}

export function isSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Partial<Session>;
  return isDeck(session.deck) && (session.game === null || isGame(session.game));
}

export const sessionStore = createPersistentStore<Session>({
  key: "calesita:la-mayoria-manda",
  version: 1,
  fallback: createSession(),
  validate: isSession,
});
