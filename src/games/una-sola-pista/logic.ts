import { getSecretWord, SCORE_MESSAGES, WORD_IDS } from "@/content/una-sola-pista";
import { createDeck, drawCard, isDeck, type Deck } from "@/games/deck";
import { isPlayer, type Player } from "@/games/players";
import { createPersistentStore } from "@/lib/storage";

export const SLUG = "una-sola-pista";
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const MAX_CLUE_LENGTH = 24;

export const CARDS_OPTIONS = [8, 13, 20] as const;
export const DEFAULT_CARDS: CardsOption = 13;

const PHASES = ["handoff", "write", "review", "guess", "outcome", "finished"] as const;
const WRITE_STEPS = ["waiting", "writing", "done"] as const;
const OUTCOMES = ["right", "wrong", "pass"] as const;

export type CardsOption = (typeof CARDS_OPTIONS)[number];
export type Phase = (typeof PHASES)[number];
/** waiting: word covered; writing: word and input on screen; done: covered for good. */
export type WriteStep = (typeof WRITE_STEPS)[number];
export type Outcome = (typeof OUTCOMES)[number];

export type Clue = {
  authorId: string;
  text: string;
  /** Removed automatically as a duplicate. */
  duplicate: boolean;
  /** Removed by hand in the review. */
  struck: boolean;
};

export type Game = {
  players: Player[];
  totalCards: CardsOption;
  /** Cards still to play; a wrong guess burns the next one too. */
  cardsLeft: number;
  score: number;
  /** Turns played, which also picks who guesses. */
  turn: number;
  phase: Phase;
  wordId: string;
  /** Index in the writers of who holds the device. */
  writerIndex: number;
  writeStep: WriteStep;
  clues: Clue[];
  lastOutcome: Outcome | null;
};

export type Session = {
  deck: Deck;
  game: Game | null;
};

export type Action =
  | { type: "start"; players: readonly Player[]; cards: CardsOption }
  | { type: "begin-clues" }
  | { type: "show-word" }
  | { type: "submit-clues"; texts: readonly string[] }
  | { type: "pass-device" }
  | { type: "toggle-strike"; index: number }
  | { type: "finish-review" }
  | { type: "judge"; outcome: Outcome }
  | { type: "next-card" }
  | { type: "end" };

export function createSession(): Session {
  return { deck: createDeck(), game: null };
}

/** With three players, each of the two writers gives two clues. */
export function getCluesPerWriter(players: number): number {
  return players === 3 ? 2 : 1;
}

/** Lowercase, no accents, no spaces. */
function simplify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, "");
}

/** The forms a clue may stand for, so "Mate", "mate" and "mates" all match. */
function getForms(text: string): string[] {
  const base = simplify(text);
  const forms = [base];
  if (base.endsWith("es")) forms.push(base.slice(0, -2));
  if (base.endsWith("s")) forms.push(base.slice(0, -1));
  return forms;
}

export function areSameClue(a: string, b: string): boolean {
  const forms = getForms(b);
  return getForms(a).some((form) => form.length > 0 && forms.includes(form));
}

/** One word, not empty, and not the secret word itself. */
export function isValidClue(text: string, secret: string): boolean {
  const trimmed = text.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= MAX_CLUE_LENGTH &&
    !/\s/.test(trimmed) &&
    !areSameClue(trimmed, secret)
  );
}

export function markDuplicates(clues: readonly Clue[]): Clue[] {
  return clues.map((clue, index) => ({
    ...clue,
    duplicate: clues.some((other, otherIndex) => otherIndex !== index && areSameClue(clue.text, other.text)),
  }));
}

export function getGuesser(game: Game): Player {
  return game.players[game.turn % game.players.length];
}

/** Everyone but the guesser, starting with the player after them. */
export function getWriters(game: Game): Player[] {
  const start = game.turn % game.players.length;
  return [...game.players.slice(start + 1), ...game.players.slice(0, start)];
}

export function getCurrentWriter(game: Game): Player {
  return getWriters(game)[game.writerIndex];
}

export function isLastWriter(game: Game): boolean {
  return game.writerIndex === getWriters(game).length - 1;
}

export function getSurvivingClues(game: Game): Clue[] {
  return game.clues.filter((clue) => !clue.duplicate && !clue.struck);
}

export function getWord(game: Game): string {
  return getSecretWord(game.wordId)?.text ?? "";
}

/** The messages are written for 13 cards, so other deck sizes are scaled to it. */
export function getScoreMessage(score: number, total: number): string {
  const scaled = Math.round((score / total) * SCORE_MESSAGES[0].from);
  const message = SCORE_MESSAGES.find((item) => scaled >= item.from);
  return (message ?? SCORE_MESSAGES[SCORE_MESSAGES.length - 1]).text;
}

function dealCard(deck: Deck) {
  const { deck: nextDeck, cardId } = drawCard(deck, WORD_IDS);
  return { deck: nextDeck, wordId: cardId };
}

function withGame(session: Session, game: Game): Session {
  return { ...session, game };
}

function cardsBurned(outcome: Outcome): number {
  return outcome === "wrong" ? 2 : 1;
}

export function reduceSession(session: Session, action: Action): Session {
  const { game } = session;

  if (action.type === "start") {
    if (game && game.phase !== "finished") return session;
    const count = action.players.length;
    if (count < MIN_PLAYERS || count > MAX_PLAYERS) return session;
    const { deck, wordId } = dealCard(session.deck);
    return {
      deck,
      game: {
        players: [...action.players],
        totalCards: action.cards,
        cardsLeft: action.cards,
        score: 0,
        turn: 0,
        phase: "handoff",
        wordId,
        writerIndex: 0,
        writeStep: "waiting",
        clues: [],
        lastOutcome: null,
      },
    };
  }

  if (!game) return session;
  if (action.type === "end") return { ...session, game: null };

  switch (game.phase) {
    case "handoff":
      return action.type === "begin-clues" ? withGame(session, { ...game, phase: "write" }) : session;
    case "write": {
      if (action.type === "show-word" && game.writeStep === "waiting") {
        return withGame(session, { ...game, writeStep: "writing" });
      }
      if (action.type === "submit-clues" && game.writeStep === "writing") {
        const word = getWord(game);
        const expected = getCluesPerWriter(game.players.length);
        if (action.texts.length !== expected || !action.texts.every((text) => isValidClue(text, word))) {
          return session;
        }
        const authorId = getCurrentWriter(game).id;
        const added = action.texts.map((text) => ({ authorId, text: text.trim(), duplicate: false, struck: false }));
        return withGame(session, { ...game, writeStep: "done", clues: [...game.clues, ...added] });
      }
      if (action.type === "pass-device" && game.writeStep === "done") {
        if (isLastWriter(game)) {
          return withGame(session, { ...game, phase: "review", clues: markDuplicates(game.clues) });
        }
        return withGame(session, { ...game, writerIndex: game.writerIndex + 1, writeStep: "waiting" });
      }
      return session;
    }
    case "review":
      if (action.type === "toggle-strike") {
        const clue = game.clues[action.index];
        if (!clue || clue.duplicate) return session;
        const clues = game.clues.map((item, index) =>
          index === action.index ? { ...item, struck: !item.struck } : item,
        );
        return withGame(session, { ...game, clues });
      }
      return action.type === "finish-review" ? withGame(session, { ...game, phase: "guess" }) : session;
    case "guess": {
      if (action.type !== "judge") return session;
      const cardsLeft = Math.max(0, game.cardsLeft - cardsBurned(action.outcome));
      return withGame(session, {
        ...game,
        phase: "outcome",
        lastOutcome: action.outcome,
        score: game.score + (action.outcome === "right" ? 1 : 0),
        cardsLeft,
      });
    }
    case "outcome": {
      if (action.type !== "next-card") return session;
      if (game.cardsLeft === 0) return withGame(session, { ...game, phase: "finished" });
      const { deck, wordId } = dealCard(session.deck);
      return {
        deck,
        game: {
          ...game,
          turn: game.turn + 1,
          phase: "handoff",
          wordId,
          writerIndex: 0,
          writeStep: "waiting",
          clues: [],
          lastOutcome: null,
        },
      };
    }
    case "finished":
      return session;
  }
}

function isClue(value: unknown): value is Clue {
  if (typeof value !== "object" || value === null) return false;
  const clue = value as Partial<Clue>;
  return (
    typeof clue.authorId === "string" &&
    typeof clue.text === "string" &&
    typeof clue.duplicate === "boolean" &&
    typeof clue.struck === "boolean"
  );
}

function isGame(value: unknown): value is Game {
  if (typeof value !== "object" || value === null) return false;
  const game = value as Partial<Game>;
  const { players } = game;
  if (!Array.isArray(players) || !players.every(isPlayer)) return false;
  const count = players.length;
  const isCount = (value: unknown, max: number) =>
    Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

  return (
    count >= MIN_PLAYERS &&
    count <= MAX_PLAYERS &&
    new Set(players.map((player) => player.id)).size === count &&
    CARDS_OPTIONS.some((option) => option === game.totalCards) &&
    isCount(game.cardsLeft, game.totalCards as number) &&
    isCount(game.score, game.totalCards as number) &&
    Number.isInteger(game.turn) &&
    (game.turn as number) >= 0 &&
    PHASES.some((phase) => phase === game.phase) &&
    typeof game.wordId === "string" &&
    WORD_IDS.includes(game.wordId) &&
    isCount(game.writerIndex, count - 2) &&
    WRITE_STEPS.some((step) => step === game.writeStep) &&
    Array.isArray(game.clues) &&
    game.clues.every(isClue) &&
    (game.lastOutcome === null || OUTCOMES.some((outcome) => outcome === game.lastOutcome)) &&
    (game.phase === "outcome") === (game.lastOutcome !== null)
  );
}

export function isSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Partial<Session>;
  return isDeck(session.deck) && (session.game === null || isGame(session.game));
}

export const sessionStore = createPersistentStore<Session>({
  key: "calesita:una-sola-pista",
  version: 1,
  fallback: createSession(),
  validate: isSession,
});
