import { getSyllable, getSyllableIds, POSITIONS, type Position } from "@/content/silaba-bomba";
import { createDeck, drawCard, isDeck, type Deck } from "@/games/deck";
import { isPlayer, type Player } from "@/games/players";
import type { RandomSource } from "@/lib/random";
import { createPersistentStore } from "@/lib/storage";

export const SLUG = "silaba-bomba";
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
/** The fuse is drawn in this range every round and never shown. */
export const FUSE_MIN_SECONDS = 20;
export const FUSE_MAX_SECONDS = 90;

export const LIVES_OPTIONS = [1, 3, 5] as const;
export const DEFAULT_LIVES: LivesOption = 3;
export const LEVELS = ["easy", "medium", "hard"] as const;
export const DEFAULT_LEVEL: Level = "medium";

const POSITION_WEIGHTS: Record<Position, number> = { start: 0.5, middle: 0.25, end: 0.25 };
const LEVEL_POSITIONS: Record<Level, readonly Position[]> = {
  easy: ["start"],
  medium: ["start", "end"],
  hard: ["start", "middle", "end"],
};

const PHASES = ["ready", "burning", "exploded", "finished"] as const;

export type LivesOption = (typeof LIVES_OPTIONS)[number];
export type Level = (typeof LEVELS)[number];
export type Phase = (typeof PHASES)[number];
export type Contestant = Player & { lives: number };

export type Game = {
  players: Contestant[];
  maxLives: LivesOption;
  level: Level;
  phase: Phase;
  syllableId: string;
  rounds: number;
  /** Set while burning. Never rendered: nobody may know when it goes off. */
  explodesAtMs: number | null;
  /** Who had the bomb at the last explosion. */
  loserId: string | null;
};

export type Session = {
  decks: Record<Position, Deck>;
  game: Game | null;
};

export type Action =
  | {
      type: "start";
      players: readonly Player[];
      lives: LivesOption;
      level: Level;
      random?: RandomSource;
    }
  | { type: "light"; now: number; random?: RandomSource }
  | { type: "explode"; now: number }
  | { type: "lose-life"; playerId: string }
  | { type: "next-round"; random?: RandomSource }
  | { type: "end" };

export function createSession(): Session {
  return { decks: { start: createDeck(), middle: createDeck(), end: createDeck() }, game: null };
}

export function getLevelPositions(level: Level): readonly Position[] {
  return LEVEL_POSITIONS[level];
}

/** Weighted draw among the positions the level allows. */
export function pickPosition(level: Level, random: RandomSource = Math.random): Position {
  const positions = LEVEL_POSITIONS[level];
  const total = positions.reduce((sum, position) => sum + POSITION_WEIGHTS[position], 0);
  let roll = random() * total;
  for (const position of positions) {
    roll -= POSITION_WEIGHTS[position];
    if (roll < 0) return position;
  }
  return positions[positions.length - 1];
}

/** A whole number of seconds between the fuse limits, inclusive. */
export function drawFuseMs(random: RandomSource = Math.random): number {
  const span = FUSE_MAX_SECONDS - FUSE_MIN_SECONDS + 1;
  return (FUSE_MIN_SECONDS + Math.min(Math.floor(random() * span), span - 1)) * 1000;
}

function dealSyllable(session: Session, level: Level, random?: RandomSource) {
  const position = pickPosition(level, random);
  const { deck, cardId } = drawCard(session.decks[position], getSyllableIds(position), random);
  return { decks: { ...session.decks, [position]: deck }, syllableId: cardId };
}

export function getAlive(game: Game): Contestant[] {
  return game.players.filter((player) => player.lives > 0);
}

export function getWinner(game: Game): Contestant | undefined {
  const alive = getAlive(game);
  return alive.length === 1 ? alive[0] : undefined;
}

export function getCurrentSyllable(game: Game) {
  return getSyllable(game.syllableId);
}

export function reduceSession(session: Session, action: Action): Session {
  const { game } = session;

  if (action.type === "start") {
    if (game && game.phase !== "finished") return session;
    const count = action.players.length;
    if (count < MIN_PLAYERS || count > MAX_PLAYERS) return session;
    const { decks, syllableId } = dealSyllable(session, action.level, action.random);
    return {
      decks,
      game: {
        players: action.players.map(({ id, name }) => ({ id, name, lives: action.lives })),
        maxLives: action.lives,
        level: action.level,
        phase: "ready",
        syllableId,
        rounds: 1,
        explodesAtMs: null,
        loserId: null,
      },
    };
  }

  if (!game) return session;
  if (action.type === "end") return { ...session, game: null };

  switch (game.phase) {
    case "ready":
      return action.type === "light"
        ? {
            ...session,
            game: { ...game, phase: "burning", explodesAtMs: action.now + drawFuseMs(action.random) },
          }
        : session;
    case "burning":
      if (action.type !== "explode" || game.explodesAtMs === null || action.now < game.explodesAtMs) {
        return session;
      }
      return { ...session, game: { ...game, phase: "exploded", explodesAtMs: null } };
    case "exploded": {
      if (action.type === "next-round" && game.loserId !== null) {
        const { decks, syllableId } = dealSyllable(session, game.level, action.random);
        return {
          decks,
          game: { ...game, phase: "ready", syllableId, rounds: game.rounds + 1, loserId: null },
        };
      }
      if (action.type !== "lose-life" || game.loserId !== null) return session;
      const loser = game.players.find((player) => player.id === action.playerId);
      if (!loser || loser.lives === 0) return session;
      const players = game.players.map((player) =>
        player.id === loser.id ? { ...player, lives: player.lives - 1 } : player,
      );
      const isOver = players.filter((player) => player.lives > 0).length <= 1;
      return {
        ...session,
        game: { ...game, players, loserId: loser.id, phase: isOver ? "finished" : "exploded" },
      };
    }
    case "finished":
      return session;
  }
}

function isContestant(value: unknown, maxLives: number): value is Contestant {
  if (!isPlayer(value)) return false;
  const { lives } = value as Partial<Contestant>;
  return Number.isInteger(lives) && (lives as number) >= 0 && (lives as number) <= maxLives;
}

function isGame(value: unknown): value is Game {
  if (typeof value !== "object" || value === null) return false;
  const game = value as Partial<Game>;
  const { players, maxLives } = game;
  if (!LIVES_OPTIONS.some((option) => option === maxLives)) return false;
  if (!Array.isArray(players) || !players.every((player) => isContestant(player, maxLives as number))) {
    return false;
  }
  const ids = players.map((player) => player.id);
  const alive = players.filter((player) => player.lives > 0).length;
  const syllable = typeof game.syllableId === "string" ? getSyllable(game.syllableId) : undefined;

  return (
    players.length >= MIN_PLAYERS &&
    players.length <= MAX_PLAYERS &&
    new Set(ids).size === players.length &&
    LEVELS.some((level) => level === game.level) &&
    PHASES.some((phase) => phase === game.phase) &&
    syllable !== undefined &&
    Number.isInteger(game.rounds) &&
    (game.phase === "burning" ? typeof game.explodesAtMs === "number" : game.explodesAtMs === null) &&
    (game.loserId === null || ids.includes(game.loserId as string)) &&
    (game.phase === "finished" ? alive <= 1 : alive >= 2)
  );
}

export function isSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Partial<Session>;
  const decks = session.decks as Partial<Record<Position, unknown>> | undefined;
  return (
    typeof decks === "object" &&
    decks !== null &&
    POSITIONS.every((position) => isDeck(decks[position])) &&
    (session.game === null || isGame(session.game))
  );
}

export const sessionStore = createPersistentStore<Session>({
  key: "calesita:silaba-bomba",
  version: 1,
  fallback: createSession(),
  validate: isSession,
});
