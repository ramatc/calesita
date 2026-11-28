import { getLocation, LOCATION_IDS } from "@/content/el-espia";
import { createDeck, drawCard, isDeck, type Deck } from "@/games/deck";
import { isPlayer, type Player } from "@/games/players";
import { shuffle, type RandomSource } from "@/lib/random";
import { createPersistentStore } from "@/lib/storage";
import { createTimer, isTimer, pauseTimer, startTimer, type Timer } from "@/lib/timer";

export const SLUG = "el-espia";
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
/** From this many players there are two spies, who do not know about each other. */
export const TWO_SPIES_FROM = 9;
/** A short list gives the spy a real chance to guess the place. */
export const PLACES_PER_GAME = 20;

export const MINUTES_OPTIONS = [5, 8, 10] as const;
export const DEFAULT_MINUTES: MinutesOption = 8;

const PHASES = ["reveal", "questions", "accuse", "guess", "result"] as const;
const REVEAL_STEPS = ["waiting", "revealed", "hidden"] as const;
const OUTCOMES = ["caught", "innocent-accused", "spy-guessed", "spy-missed", "timeout"] as const;

export type MinutesOption = (typeof MINUTES_OPTIONS)[number];
export type Phase = (typeof PHASES)[number];
export type RevealStep = (typeof REVEAL_STEPS)[number];
export type Outcome = (typeof OUTCOMES)[number];

export type Game = {
  players: Player[];
  locationId: string;
  /** The places the spy can choose from, the real one included. */
  placeIds: string[];
  spyIds: string[];
  /** One role per seat, in seat order; spies get an empty one. */
  roles: string[];
  showRoles: boolean;
  minutes: MinutesOption;
  phase: Phase;
  revealIndex: number;
  revealStep: RevealStep;
  /** Who asks the first question. */
  firstAskerIndex: number;
  timer: Timer;
  /** Everyone can accuse once per game. */
  accusedBy: string[];
  /** Who accuses, once chosen during the accuse phase. */
  accuserId: string | null;
  /** Who claims to be the spy, once chosen during the guess phase. */
  guesserId: string | null;
  outcome: Outcome | null;
  /** The accused seat or the guessed place, for the result screen. */
  resultTargetId: string | null;
};

export type Session = {
  deck: Deck;
  game: Game | null;
};

export type Action =
  | {
      type: "start";
      players: readonly Player[];
      minutes: MinutesOption;
      showRoles: boolean;
      random?: RandomSource;
    }
  | { type: "reveal" }
  | { type: "hide" }
  | { type: "pass"; now: number }
  | { type: "pause"; now: number }
  | { type: "resume"; now: number }
  | { type: "timeout"; now: number }
  | { type: "open-accuse"; now: number }
  | { type: "choose-accuser"; playerId: string }
  | { type: "accuse"; accusedId: string }
  | { type: "open-guess"; now: number }
  | { type: "choose-guesser"; playerId: string }
  | { type: "guess"; placeId: string }
  | { type: "cancel"; now: number }
  | { type: "play-again"; random?: RandomSource }
  | { type: "end" };

export function createSession(): Session {
  return { deck: createDeck(), game: null };
}

export function getSpyCount(players: number): number {
  return players >= TWO_SPIES_FROM ? 2 : 1;
}

function pickIndex(count: number, random: RandomSource) {
  return Math.min(Math.floor(random() * count), count - 1);
}

type Settings = Pick<Game, "minutes" | "showRoles">;

function createGame(
  deck: Deck,
  players: readonly Player[],
  settings: Settings,
  random: RandomSource = Math.random,
): Session {
  const { deck: nextDeck, cardId: locationId } = drawCard(deck, LOCATION_IDS, random);
  const decoys = shuffle(
    LOCATION_IDS.filter((id) => id !== locationId),
    random,
  ).slice(0, PLACES_PER_GAME - 1);
  const placeIds = LOCATION_IDS.filter((id) => id === locationId || decoys.includes(id));
  const spyIds = shuffle(
    players.map((player) => player.id),
    random,
  ).slice(0, getSpyCount(players.length));
  const roles = shuffle(getLocation(locationId)?.roles ?? [], random);
  let roleIndex = 0;

  return {
    deck: nextDeck,
    game: {
      players: [...players],
      locationId,
      placeIds,
      spyIds,
      roles: players.map((player) =>
        spyIds.includes(player.id) ? "" : (roles[roleIndex++ % roles.length] ?? ""),
      ),
      ...settings,
      phase: "reveal",
      revealIndex: 0,
      revealStep: "waiting",
      firstAskerIndex: pickIndex(players.length, random),
      timer: createTimer(settings.minutes * 60),
      accusedBy: [],
      accuserId: null,
      guesserId: null,
      outcome: null,
      resultTargetId: null,
    },
  };
}

export function isSpy(game: Game, playerId: string): boolean {
  return game.spyIds.includes(playerId);
}

export function getSpies(game: Game): Player[] {
  return game.players.filter((player) => isSpy(game, player.id));
}

export function getRevealPlayer(game: Game): Player {
  return game.players[game.revealIndex];
}

export function isLastReveal(game: Game): boolean {
  return game.revealIndex === game.players.length - 1;
}

export function getFirstAsker(game: Game): Player {
  return game.players[game.firstAskerIndex];
}

export function getLocationName(game: Game): string {
  return getLocation(game.locationId)?.name ?? "";
}

/** What a player sees on their card. Only call it where that player alone sees the screen. */
export function getCardFor(game: Game, playerId: string): { place: string; role: string } | null {
  if (isSpy(game, playerId)) return null;
  const index = game.players.findIndex((player) => player.id === playerId);
  return { place: getLocationName(game), role: game.showRoles ? game.roles[index] : "" };
}

export function canAccuse(game: Game, playerId: string): boolean {
  return !game.accusedBy.includes(playerId);
}

/** The group wins only by catching a spy. */
export function didGroupWin(game: Game): boolean {
  return game.outcome === "caught" || game.outcome === "spy-missed";
}

function withGame(session: Session, game: Game): Session {
  return { ...session, game };
}

function finish(game: Game, outcome: Outcome, resultTargetId: string | null = null): Game {
  return {
    ...game,
    phase: "result",
    outcome,
    resultTargetId,
    accuserId: null,
    guesserId: null,
    timer: { ...game.timer, deadlineMs: null },
  };
}

function isOver(game: Game, now: number) {
  return game.timer.deadlineMs !== null && now >= game.timer.deadlineMs;
}

function reduceReveal(session: Session, game: Game, action: Action): Session {
  switch (action.type) {
    case "reveal":
      return game.revealStep === "waiting"
        ? withGame(session, { ...game, revealStep: "revealed" })
        : session;
    case "hide":
      return game.revealStep === "revealed"
        ? withGame(session, { ...game, revealStep: "hidden" })
        : session;
    case "pass":
      if (game.revealStep !== "hidden") return session;
      if (isLastReveal(game)) {
        return withGame(session, {
          ...game,
          phase: "questions",
          timer: startTimer(game.timer, action.now),
        });
      }
      return withGame(session, { ...game, revealIndex: game.revealIndex + 1, revealStep: "waiting" });
    default:
      return session;
  }
}

function isMember(game: Game, id: string) {
  return game.players.some((player) => player.id === id);
}

function reduceQuestions(session: Session, game: Game, action: Action): Session {
  if ("now" in action && isOver(game, action.now)) return withGame(session, finish(game, "timeout"));
  const isPaused = game.timer.deadlineMs === null;

  switch (action.type) {
    case "pause":
      return isPaused ? session : withGame(session, { ...game, timer: pauseTimer(game.timer, action.now) });
    case "resume":
      return isPaused ? withGame(session, { ...game, timer: startTimer(game.timer, action.now) }) : session;
    case "open-accuse":
      if (!game.players.some((player) => canAccuse(game, player.id))) return session;
      return withGame(session, { ...game, phase: "accuse", timer: pauseTimer(game.timer, action.now) });
    case "open-guess":
      return withGame(session, { ...game, phase: "guess", timer: pauseTimer(game.timer, action.now) });
    default:
      return session;
  }
}

function backToQuestions(game: Game, now: number): Game {
  return {
    ...game,
    phase: "questions",
    accuserId: null,
    guesserId: null,
    timer: startTimer(game.timer, now),
  };
}

export function reduceSession(session: Session, action: Action): Session {
  const { game } = session;

  if (action.type === "start") {
    if (game && game.phase !== "result") return session;
    const count = action.players.length;
    if (count < MIN_PLAYERS || count > MAX_PLAYERS) return session;
    return createGame(
      session.deck,
      action.players,
      { minutes: action.minutes, showRoles: action.showRoles },
      action.random,
    );
  }

  if (!game) return session;
  if (action.type === "end") return { ...session, game: null };

  switch (game.phase) {
    case "reveal":
      return reduceReveal(session, game, action);
    case "questions":
      return reduceQuestions(session, game, action);
    case "accuse":
      if (action.type === "cancel") return withGame(session, backToQuestions(game, action.now));
      if (action.type === "choose-accuser" && game.accuserId === null) {
        if (!isMember(game, action.playerId) || !canAccuse(game, action.playerId)) return session;
        return withGame(session, { ...game, accuserId: action.playerId });
      }
      if (
        action.type === "accuse" &&
        game.accuserId &&
        action.accusedId !== game.accuserId &&
        isMember(game, action.accusedId)
      ) {
        const accused = { ...game, accusedBy: [...game.accusedBy, game.accuserId] };
        return withGame(
          session,
          finish(accused, isSpy(game, action.accusedId) ? "caught" : "innocent-accused", action.accusedId),
        );
      }
      return session;
    case "guess":
      if (action.type === "cancel") return withGame(session, backToQuestions(game, action.now));
      if (action.type === "choose-guesser" && game.guesserId === null) {
        return isMember(game, action.playerId)
          ? withGame(session, { ...game, guesserId: action.playerId })
          : session;
      }
      if (
        action.type === "guess" &&
        game.guesserId !== null &&
        isSpy(game, game.guesserId) &&
        game.placeIds.includes(action.placeId)
      ) {
        const outcome = action.placeId === game.locationId ? "spy-guessed" : "spy-missed";
        return withGame(session, finish(game, outcome, action.placeId));
      }
      return session;
    case "result":
      return action.type === "play-again"
        ? createGame(
            session.deck,
            game.players,
            { minutes: game.minutes, showRoles: game.showRoles },
            action.random,
          )
        : session;
  }
}

function isIndex(value: unknown, length: number): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < length;
}

function isGame(value: unknown): value is Game {
  if (typeof value !== "object" || value === null) return false;
  const game = value as Partial<Game>;
  if (!Array.isArray(game.players) || !game.players.every(isPlayer)) return false;

  const ids = game.players.map((player) => player.id);
  const count = ids.length;
  const isSeat = (id: unknown) => typeof id === "string" && ids.includes(id);
  const isSeatOrNull = (id: unknown) => id === null || isSeat(id);
  const isStrings = (list: unknown): list is string[] =>
    Array.isArray(list) && list.every((item) => typeof item === "string");

  return (
    count >= MIN_PLAYERS &&
    count <= MAX_PLAYERS &&
    new Set(ids).size === count &&
    typeof game.locationId === "string" &&
    LOCATION_IDS.includes(game.locationId) &&
    isStrings(game.placeIds) &&
    game.placeIds.includes(game.locationId) &&
    game.placeIds.every((id) => LOCATION_IDS.includes(id)) &&
    isStrings(game.spyIds) &&
    game.spyIds.length === getSpyCount(count) &&
    game.spyIds.every(isSeat) &&
    isStrings(game.roles) &&
    game.roles.length === count &&
    typeof game.showRoles === "boolean" &&
    MINUTES_OPTIONS.some((option) => option === game.minutes) &&
    PHASES.some((phase) => phase === game.phase) &&
    isIndex(game.revealIndex, count) &&
    REVEAL_STEPS.some((step) => step === game.revealStep) &&
    isIndex(game.firstAskerIndex, count) &&
    isTimer(game.timer) &&
    isStrings(game.accusedBy) &&
    game.accusedBy.every(isSeat) &&
    isSeatOrNull(game.accuserId) &&
    isSeatOrNull(game.guesserId) &&
    (game.phase === "result"
      ? OUTCOMES.some((outcome) => outcome === game.outcome)
      : game.outcome === null) &&
    (game.resultTargetId === null || typeof game.resultTargetId === "string")
  );
}

export function isSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Partial<Session>;
  return isDeck(session.deck) && (session.game === null || isGame(session.game));
}

export const sessionStore = createPersistentStore<Session>({
  key: "calesita:el-espia",
  version: 1,
  fallback: createSession(),
  validate: isSession,
});
