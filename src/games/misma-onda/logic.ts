import { SPECTRUM_IDS } from "@/content/misma-onda";
import { createDeck, drawCard, isDeck, type Deck } from "@/games/deck";
import { createTeams, isPlayer, isTeam, type Player, type Team } from "@/games/players";
import type { RandomSource } from "@/lib/random";
import { createPersistentStore } from "@/lib/storage";

export const SLUG = "misma-onda";
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 16;
/** Two teams need someone to guess on each side besides the psychic. */
export const MIN_TEAM_PLAYERS = 4;

export const DIAL_MIN = 0;
export const DIAL_MAX = 100;
export const DIAL_START = 50;
/** The target never lands right against an edge. */
export const TARGET_MIN = 5;
export const TARGET_MAX = 95;
export const SCORING_ZONES = [
  { points: 4, maxDistance: 4 },
  { points: 3, maxDistance: 9 },
  { points: 2, maxDistance: 14 },
] as const;
export const BET_POINTS = 1;
export const COOP_ROUNDS = 7;

export const GOAL_OPTIONS = [7, 10, 15] as const;
export const DEFAULT_GOAL: GoalOption = 10;
export const MODES = ["teams", "coop"] as const;

const PHASES = ["handoff", "psychic", "guess", "bet", "reveal", "finished"] as const;
const BETS = ["left", "right"] as const;

export type GoalOption = (typeof GOAL_OPTIONS)[number];
export type Mode = (typeof MODES)[number];
export type Phase = (typeof PHASES)[number];
export type Bet = (typeof BETS)[number];

export type Game = {
  mode: Mode;
  players: Player[];
  /** Two teams, or a single one in coop mode. */
  teams: Team[];
  goal: GoalOption;
  turnIndex: number;
  /** Turns already played by each team, which also picks the next psychic. */
  turnsPlayed: number[];
  phase: Phase;
  spectrumId: string;
  target: number;
  dial: number;
  bet: Bet | null;
  /** Points of the last reveal, for the team that played and for the rival's bet. */
  lastPoints: number;
  lastBetPoints: number;
};

export type Session = {
  deck: Deck;
  game: Game | null;
};

export type Action =
  | {
      type: "start";
      players: readonly Player[];
      mode: Mode;
      goal: GoalOption;
      teamNames?: readonly string[];
      random?: RandomSource;
    }
  | { type: "show-target" }
  | { type: "hide-target" }
  | { type: "move-dial"; value: number }
  | { type: "lock-dial" }
  | { type: "bet"; bet: Bet }
  | { type: "next-turn"; random?: RandomSource }
  | { type: "end" };

export function createSession(): Session {
  return { deck: createDeck(), game: null };
}

export function getMinPlayers(mode: Mode): number {
  return mode === "teams" ? MIN_TEAM_PLAYERS : MIN_PLAYERS;
}

export function scoreGuess(dial: number, target: number): number {
  const distance = Math.abs(dial - target);
  return SCORING_ZONES.find((zone) => distance <= zone.maxDistance)?.points ?? 0;
}

/** Which side of the dial the target is on, or null when the dial hit it exactly. */
export function getTargetSide(dial: number, target: number): Bet | null {
  if (target === dial) return null;
  return target < dial ? "left" : "right";
}

/** The rival wins a point for the right side, unless the team scored the top zone. */
export function scoreBet(bet: Bet | null, dial: number, target: number): number {
  if (bet === null || scoreGuess(dial, target) === SCORING_ZONES[0].points) return 0;
  return getTargetSide(dial, target) === bet ? BET_POINTS : 0;
}

function randomTarget(random: RandomSource) {
  const span = TARGET_MAX - TARGET_MIN + 1;
  return TARGET_MIN + Math.min(Math.floor(random() * span), span - 1);
}

function clampDial(value: number) {
  return Math.round(Math.min(DIAL_MAX, Math.max(DIAL_MIN, value)));
}

function dealTurn(deck: Deck, random: RandomSource = Math.random) {
  const { deck: nextDeck, cardId } = drawCard(deck, SPECTRUM_IDS, random);
  return { deck: nextDeck, spectrumId: cardId, target: randomTarget(random) };
}

export function getTurnTeam(game: Game): Team {
  return game.teams[game.turnIndex];
}

export function getRivalTeam(game: Game): Team | undefined {
  return game.mode === "teams" ? game.teams[1 - game.turnIndex] : undefined;
}

/** Psychics take turns inside each team. */
export function getPsychic(game: Game): Player {
  const team = getTurnTeam(game);
  const id = team.playerIds[game.turnsPlayed[game.turnIndex] % team.playerIds.length];
  return game.players.find((player) => player.id === id) ?? game.players[0];
}

export function getCoopRound(game: Game): number {
  return game.turnsPlayed[0] + 1;
}

function isGameOver(game: Game): boolean {
  if (game.mode === "coop") return game.turnsPlayed[0] >= COOP_ROUNDS;
  return game.teams.some((team) => team.score >= game.goal);
}

function createTeamsFor(players: readonly Player[], mode: Mode, names: readonly string[] = []) {
  if (mode === "teams") return createTeams(players, names);
  return [{ id: "team-1", name: "Todos", playerIds: players.map((player) => player.id), score: 0 }];
}

function withGame(session: Session, game: Game): Session {
  return { ...session, game };
}

function reveal(game: Game): Game {
  const points = scoreGuess(game.dial, game.target);
  const betPoints = game.mode === "teams" ? scoreBet(game.bet, game.dial, game.target) : 0;
  const rival = getRivalTeam(game);
  const teams = game.teams.map((team) => {
    if (team.id === getTurnTeam(game).id) return { ...team, score: team.score + points };
    if (team.id === rival?.id) return { ...team, score: team.score + betPoints };
    return team;
  });
  const turnsPlayed = game.turnsPlayed.map((count, index) =>
    index === game.turnIndex ? count + 1 : count,
  );
  return { ...game, teams, turnsPlayed, phase: "reveal", lastPoints: points, lastBetPoints: betPoints };
}

export function reduceSession(session: Session, action: Action): Session {
  const { game } = session;

  if (action.type === "start") {
    if (game && game.phase !== "finished") return session;
    const count = action.players.length;
    if (count < getMinPlayers(action.mode) || count > MAX_PLAYERS) return session;
    const teams = createTeamsFor(action.players, action.mode, action.teamNames);
    const { deck, spectrumId, target } = dealTurn(session.deck, action.random);
    return {
      deck,
      game: {
        mode: action.mode,
        players: [...action.players],
        teams,
        goal: action.goal,
        turnIndex: 0,
        turnsPlayed: teams.map(() => 0),
        phase: "handoff",
        spectrumId,
        target,
        dial: DIAL_START,
        bet: null,
        lastPoints: 0,
        lastBetPoints: 0,
      },
    };
  }

  if (!game) return session;
  if (action.type === "end") return { ...session, game: null };

  switch (game.phase) {
    case "handoff":
      return action.type === "show-target" ? withGame(session, { ...game, phase: "psychic" }) : session;
    case "psychic":
      return action.type === "hide-target" ? withGame(session, { ...game, phase: "guess" }) : session;
    case "guess":
      if (action.type === "move-dial") {
        return Number.isFinite(action.value)
          ? withGame(session, { ...game, dial: clampDial(action.value) })
          : session;
      }
      if (action.type === "lock-dial") {
        return withGame(session, game.mode === "teams" ? { ...game, phase: "bet" } : reveal(game));
      }
      return session;
    case "bet":
      return action.type === "bet" ? withGame(session, reveal({ ...game, bet: action.bet })) : session;
    case "reveal": {
      if (action.type !== "next-turn") return session;
      if (isGameOver(game)) return withGame(session, { ...game, phase: "finished" });
      const { deck, spectrumId, target } = dealTurn(session.deck, action.random);
      return {
        deck,
        game: {
          ...game,
          turnIndex: (game.turnIndex + 1) % game.teams.length,
          phase: "handoff",
          spectrumId,
          target,
          dial: DIAL_START,
          bet: null,
        },
      };
    }
    case "finished":
      return session;
  }
}

/** Whether the reveal on screen ends the game, so the button can say so. */
export function endsAfterReveal(game: Game): boolean {
  return game.phase === "reveal" && isGameOver(game);
}

function isDialValue(value: unknown, min = DIAL_MIN, max = DIAL_MAX) {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

function isGame(value: unknown): value is Game {
  if (typeof value !== "object" || value === null) return false;
  const game = value as Partial<Game>;
  const { players, teams, turnsPlayed } = game;
  if (!Array.isArray(players) || !players.every(isPlayer)) return false;
  if (!Array.isArray(teams) || !teams.every(isTeam)) return false;
  const ids = players.map((player) => player.id);
  const expectedTeams = game.mode === "teams" ? 2 : 1;

  return (
    MODES.some((mode) => mode === game.mode) &&
    players.length >= getMinPlayers(game.mode as Mode) &&
    players.length <= MAX_PLAYERS &&
    new Set(ids).size === players.length &&
    teams.length === expectedTeams &&
    teams.every((team) => team.playerIds.length > 0 && team.playerIds.every((id) => ids.includes(id))) &&
    GOAL_OPTIONS.some((goal) => goal === game.goal) &&
    Number.isInteger(game.turnIndex) &&
    (game.turnIndex as number) >= 0 &&
    (game.turnIndex as number) < expectedTeams &&
    Array.isArray(turnsPlayed) &&
    turnsPlayed.length === expectedTeams &&
    turnsPlayed.every((count) => Number.isInteger(count) && count >= 0) &&
    PHASES.some((phase) => phase === game.phase) &&
    typeof game.spectrumId === "string" &&
    SPECTRUM_IDS.includes(game.spectrumId) &&
    isDialValue(game.target, TARGET_MIN, TARGET_MAX) &&
    isDialValue(game.dial) &&
    (game.bet === null || BETS.some((bet) => bet === game.bet)) &&
    Number.isInteger(game.lastPoints) &&
    Number.isInteger(game.lastBetPoints)
  );
}

export function isSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Partial<Session>;
  return isDeck(session.deck) && (session.game === null || isGame(session.game));
}

export const sessionStore = createPersistentStore<Session>({
  key: "calesita:misma-onda",
  version: 1,
  fallback: createSession(),
  validate: isSession,
});
