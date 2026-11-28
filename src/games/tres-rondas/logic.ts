import { ROUND_CARDS } from "@/content/tres-rondas";
import { createDeck, drawCard, isDeck, type Deck } from "@/games/deck";
import { createTeams, isPlayer, isTeam, type Player, type Team } from "@/games/players";
import { shuffle, type RandomSource } from "@/lib/random";
import { createPersistentStore } from "@/lib/storage";
import { createTimer, isTimer, pauseTimer, startTimer, type Timer } from "@/lib/timer";

export const SLUG = "tres-rondas";
export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 16;
export const ROUNDS = 3;
export const OWN_CARDS_PER_PLAYER = 3;
export const MAX_CARD_LENGTH = 40;

export const CARDS_OPTIONS = [30, 40, 50] as const;
export const SECONDS_OPTIONS = [30, 45, 60] as const;
export const DEFAULT_CARDS: CardsOption = 40;
export const DEFAULT_SECONDS: SecondsOption = 45;

const CARD_IDS = ROUND_CARDS.map((card) => card.id);
const PHASES = ["own-cards", "handoff", "acting", "turn-over", "round-over", "finished"] as const;
const OWN_STEPS = ["waiting", "writing", "done"] as const;

export type CardsOption = (typeof CARDS_OPTIONS)[number];
export type SecondsOption = (typeof SECONDS_OPTIONS)[number];
export type Phase = (typeof PHASES)[number];
export type OwnStep = (typeof OWN_STEPS)[number];

export type Game = {
  players: Player[];
  teams: Team[];
  seconds: SecondsOption;
  /** The game's deck as text, the app's cards and the players' own. */
  cards: string[];
  /** 1 to 3: talk freely, one word, then mime. */
  round: number;
  /** Indexes in cards still to guess this round; the first one is on screen. */
  pile: number[];
  turnIndex: 0 | 1;
  /** Turns played by each team, which also picks the next clue giver. */
  turnsPlayed: [number, number];
  turnHits: number;
  phase: Phase;
  timer: Timer;
  /** While players write their own cards: who holds the device. */
  ownIndex: number;
  ownStep: OwnStep;
};

export type Session = {
  deck: Deck;
  game: Game | null;
};

type TimedAction = { type: "begin-turn" | "hit" | "pass" | "expire" | "pause" | "resume"; now: number };

export type Action =
  | {
      type: "start";
      players: readonly Player[];
      teamNames?: readonly string[];
      cards: CardsOption;
      seconds: SecondsOption;
      ownCards: boolean;
      random?: RandomSource;
    }
  | { type: "show-own" }
  | { type: "submit-own"; texts: readonly string[] }
  | { type: "pass-own"; random?: RandomSource }
  | TimedAction
  | { type: "next-turn"; random?: RandomSource }
  | { type: "next-round"; now: number; random?: RandomSource }
  | { type: "end" };

export function createSession(): Session {
  return { deck: createDeck(), game: null };
}

/** Passing is not allowed in the first round. */
export function canPass(game: Game): boolean {
  return game.round > 1 && game.pile.length > 1;
}

export function getTurnTeam(game: Game): Team {
  return game.teams[game.turnIndex];
}

/** Clue givers take turns inside each team. */
export function getGiver(game: Game): Player {
  const team = getTurnTeam(game);
  const id = team.playerIds[game.turnsPlayed[game.turnIndex] % team.playerIds.length];
  return game.players.find((player) => player.id === id) ?? game.players[0];
}

export function getCurrentCard(game: Game): string | undefined {
  const index = game.pile[0];
  return index === undefined ? undefined : game.cards[index];
}

export function getOwnWriter(game: Game): Player {
  return game.players[game.ownIndex];
}

export function isValidOwnCard(text: string): boolean {
  const trimmed = text.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_CARD_LENGTH;
}

function drawCards(deck: Deck, count: number, random?: RandomSource) {
  let current = deck;
  const texts: string[] = [];
  for (let index = 0; index < Math.min(count, CARD_IDS.length); index += 1) {
    const { deck: next, cardId } = drawCard(current, CARD_IDS, random);
    current = next;
    texts.push(ROUND_CARDS.find((card) => card.id === cardId)?.text ?? "");
  }
  return { deck: current, texts };
}

function fullPile(game: Game, random?: RandomSource) {
  return shuffle(
    game.cards.map((_, index) => index),
    random,
  );
}

function withGame(session: Session, game: Game): Session {
  return { ...session, game };
}

function endTurn(game: Game): Game {
  const turnsPlayed: [number, number] = [...game.turnsPlayed];
  turnsPlayed[game.turnIndex] += 1;
  return {
    ...game,
    phase: "turn-over",
    turnsPlayed,
    timer: createTimer(game.seconds),
  };
}

function reduceActing(game: Game, action: TimedAction): Game {
  const { deadlineMs } = game.timer;
  const isPaused = deadlineMs === null;
  if (deadlineMs !== null && action.now >= deadlineMs) return endTurn(game);

  switch (action.type) {
    case "pause":
      return isPaused ? game : { ...game, timer: pauseTimer(game.timer, action.now) };
    case "resume":
      return isPaused ? { ...game, timer: startTimer(game.timer, action.now) } : game;
    case "hit": {
      if (isPaused) return game;
      const [, ...pile] = game.pile;
      const teams = game.teams.map((team, index) =>
        index === game.turnIndex ? { ...team, score: team.score + 1 } : team,
      );
      const next = { ...game, pile, teams, turnHits: game.turnHits + 1 };
      if (pile.length > 0) return next;
      if (game.round === ROUNDS) return { ...next, phase: "finished", timer: pauseTimer(game.timer, action.now) };
      // The giver keeps the seconds left and starts the next round with them.
      return { ...next, phase: "round-over", timer: pauseTimer(game.timer, action.now) };
    }
    case "pass": {
      if (isPaused || !canPass(game)) return game;
      const [first, ...rest] = game.pile;
      return { ...game, pile: [...rest, first] };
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
    const { deck, texts } = drawCards(session.deck, action.cards, action.random);
    const base: Game = {
      players: [...action.players],
      teams: createTeams(action.players, action.teamNames),
      seconds: action.seconds,
      cards: texts,
      round: 1,
      pile: [],
      turnIndex: 0,
      turnsPlayed: [0, 0],
      turnHits: 0,
      phase: action.ownCards ? "own-cards" : "handoff",
      timer: createTimer(action.seconds),
      ownIndex: 0,
      ownStep: "waiting",
    };
    return { deck, game: action.ownCards ? base : { ...base, pile: fullPile(base, action.random) } };
  }

  if (!game) return session;
  if (action.type === "end") return { ...session, game: null };

  switch (game.phase) {
    case "own-cards":
      if (action.type === "show-own" && game.ownStep === "waiting") {
        return withGame(session, { ...game, ownStep: "writing" });
      }
      if (action.type === "submit-own" && game.ownStep === "writing") {
        if (action.texts.length !== OWN_CARDS_PER_PLAYER || !action.texts.every(isValidOwnCard)) return session;
        return withGame(session, {
          ...game,
          ownStep: "done",
          cards: [...game.cards, ...action.texts.map((text) => text.trim())],
        });
      }
      if (action.type === "pass-own" && game.ownStep === "done") {
        if (game.ownIndex < game.players.length - 1) {
          return withGame(session, { ...game, ownIndex: game.ownIndex + 1, ownStep: "waiting" });
        }
        return withGame(session, { ...game, phase: "handoff", pile: fullPile(game, action.random) });
      }
      return session;
    case "handoff":
      if (action.type !== "begin-turn") return session;
      return withGame(session, {
        ...game,
        phase: "acting",
        turnHits: 0,
        timer: startTimer(createTimer(game.seconds), action.now),
      });
    case "acting": {
      if (!("now" in action) || action.type === "next-round" || action.type === "begin-turn") return session;
      const next = reduceActing(game, action);
      return next === game ? session : withGame(session, next);
    }
    case "turn-over":
      if (action.type !== "next-turn") return session;
      return withGame(session, {
        ...game,
        phase: "handoff",
        turnIndex: game.turnIndex === 0 ? 1 : 0,
        pile: shuffle(game.pile, action.random),
      });
    case "round-over":
      if (action.type !== "next-round") return session;
      return withGame(session, {
        ...game,
        round: game.round + 1,
        pile: fullPile(game, action.random),
        phase: "acting",
        timer: startTimer(game.timer, action.now),
      });
    case "finished":
      return session;
  }
}

function isIndexList(value: unknown, length: number): value is number[] {
  return (
    Array.isArray(value) &&
    value.every((index) => Number.isInteger(index) && index >= 0 && index < length) &&
    new Set(value).size === value.length
  );
}

function isGame(value: unknown): value is Game {
  if (typeof value !== "object" || value === null) return false;
  const game = value as Partial<Game>;
  const { players, teams, cards } = game;
  if (!Array.isArray(players) || !players.every(isPlayer)) return false;
  if (!Array.isArray(teams) || teams.length !== 2 || !teams.every(isTeam)) return false;
  if (!Array.isArray(cards) || !cards.every((card) => typeof card === "string")) return false;
  const isCount = (value: unknown) => Number.isInteger(value) && (value as number) >= 0;

  return (
    players.length >= MIN_PLAYERS &&
    players.length <= MAX_PLAYERS &&
    new Set(players.map((player) => player.id)).size === players.length &&
    SECONDS_OPTIONS.some((option) => option === game.seconds) &&
    Number.isInteger(game.round) &&
    (game.round as number) >= 1 &&
    (game.round as number) <= ROUNDS &&
    isIndexList(game.pile, cards.length) &&
    (game.turnIndex === 0 || game.turnIndex === 1) &&
    Array.isArray(game.turnsPlayed) &&
    game.turnsPlayed.length === 2 &&
    game.turnsPlayed.every(isCount) &&
    isCount(game.turnHits) &&
    PHASES.some((phase) => phase === game.phase) &&
    isTimer(game.timer) &&
    Number.isInteger(game.ownIndex) &&
    (game.ownIndex as number) >= 0 &&
    (game.ownIndex as number) < players.length &&
    OWN_STEPS.some((step) => step === game.ownStep) &&
    (game.phase !== "acting" || (game.pile as number[]).length > 0)
  );
}

export function isSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Partial<Session>;
  return isDeck(session.deck) && (session.game === null || isGame(session.game));
}

export const sessionStore = createPersistentStore<Session>({
  key: "calesita:tres-rondas",
  version: 1,
  fallback: createSession(),
  validate: isSession,
});
