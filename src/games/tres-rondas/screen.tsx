"use client";

import { ArrowRight, Check, Eye, EyeOff, Play, SkipForward } from "lucide-react";
import { useState, type ReactNode } from "react";

import { CharacterAvatar } from "@/components/characters/character-avatar";
import { CharacterSelector } from "@/components/characters/character-selector";
import { OptionGroup } from "@/components/design/option-group";
import { GameFrame } from "@/components/game/game-frame";
import { GameResults } from "@/components/game/game-results";
import { GameSetup } from "@/components/game/game-setup";
import { GameTimer } from "@/components/game/game-timer";
import { PlayerNamesFields } from "@/components/game/player-names-fields";
import { PromptCard } from "@/components/game/prompt-card";
import { RoundIndicator } from "@/components/game/round-indicator";
import { Scoreboard } from "@/components/game/scoreboard";
import { TeamNamesFields } from "@/components/game/team-names-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getGameBySlug } from "@/content/catalog";
import { createPlayers, getLeaders } from "@/games/players";
import {
  canPass,
  CARDS_OPTIONS,
  DEFAULT_CARDS,
  DEFAULT_SECONDS,
  getCurrentCard,
  getGiver,
  getOwnWriter,
  getTurnTeam,
  isValidOwnCard,
  MAX_CARD_LENGTH,
  OWN_CARDS_PER_PLAYER,
  reduceSession,
  ROUNDS,
  SECONDS_OPTIONS,
  sessionStore,
  SLUG,
  type Action,
  type CardsOption,
  type Game,
  type SecondsOption,
} from "@/games/tres-rondas/logic";
import { useGameCast } from "@/hooks/use-game-cast";
import { useGameSession } from "@/hooks/use-game-session";
import { useMatchRecording } from "@/hooks/use-match-recording";
import { getGameNames, getGameSeatIdentities } from "@/lib/character-cast";
import { scoredTeamsResult } from "@/lib/match-result";
import { playerNamesStore } from "@/lib/player-names";
import type { GameCategory } from "@/types/game";

const OWN_OPTIONS = ["off", "on"] as const;
type OwnOption = (typeof OWN_OPTIONS)[number];

const ROUND_RULES: Record<number, { title: string; rule: string }> = {
  1: { title: "Ronda 1: hablando", rule: "Decí lo que quieras, menos el nombre de la carta. No se puede pasar." },
  2: { title: "Ronda 2: una palabra", rule: "Solo una palabra por carta. Se puede pasar." },
  3: { title: "Ronda 3: mímica", rule: "Sin hablar. Se valen sonidos. Se puede pasar." },
};

type ViewProps = {
  game: Game;
  dispatch: (action: Action) => void;
};

export function toMatchDraft(game: Game) {
  return scoredTeamsResult(
    SLUG,
    game.teams.map((team) => ({ id: team.id, name: team.name, seatIds: [...team.playerIds], score: team.score })),
    getGameSeatIdentities(SLUG, game.players),
  );
}

function Column({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 pb-4">{children}</div>;
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-arcade-panel bg-card p-6 text-center arcade-edge">
      {children}
    </div>
  );
}

function Headline({ children }: { children: ReactNode }) {
  return <h1 className="font-display text-5xl leading-none text-brand-yellow">{children}</h1>;
}

function Scores({ game }: { game: Game }) {
  const { forSeats } = useGameCast(SLUG);
  return (
    <Scoreboard
      label="Cartas adivinadas"
      entries={game.teams.map((team) => ({
        id: team.id,
        name: team.name,
        characters: forSeats(team.playerIds),
        value: team.score,
        highlighted: team.id === getTurnTeam(game).id,
      }))}
    />
  );
}

function OwnCardsForm({ game, dispatch }: ViewProps) {
  const [texts, setTexts] = useState<string[]>(() => Array.from({ length: OWN_CARDS_PER_PLAYER }, () => ""));
  const valid = texts.every(isValidOwnCard);
  return (
    <Column>
      <p className="text-center text-xl">
        {getOwnWriter(game).name}, escribí {OWN_CARDS_PER_PLAYER} cartas: amigos en común, chistes
        internos, lo que quieras.
      </p>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) dispatch({ type: "submit-own", texts });
        }}
      >
        {texts.map((text, index) => (
          <Input
            key={index}
            aria-label={`Carta ${index + 1}`}
            placeholder={`Carta ${index + 1}`}
            className="h-14 text-xl"
            maxLength={MAX_CARD_LENGTH}
            autoComplete="off"
            value={text}
            onChange={(event) =>
              setTexts(texts.map((item, position) => (position === index ? event.target.value : item)))
            }
          />
        ))}
        <Button type="submit" variant="marquee" size="xl" className="w-full" disabled={!valid}>
          <EyeOff />
          Ocultar y guardar
        </Button>
      </form>
    </Column>
  );
}

function OwnCardsView({ game, dispatch }: ViewProps) {
  const writer = getOwnWriter(game);
  const character = useGameCast(SLUG).forSeat(writer.id);

  if (game.ownStep === "writing") return <OwnCardsForm key={writer.id} game={game} dispatch={dispatch} />;

  if (game.ownStep === "done") {
    const isLast = game.ownIndex === game.players.length - 1;
    return (
      <Column>
        <Panel>
          <Headline>Cartas guardadas</Headline>
          <p className="text-xl">
            {isLast ? "Ya escribieron todos. Se mezclan con las de la app." : `Pasale el celular a ${game.players[game.ownIndex + 1].name}.`}
          </p>
        </Panel>
        <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "pass-own" })}>
          <ArrowRight />
          {isLast ? "Empezar a jugar" : "Pasar al siguiente"}
        </Button>
      </Column>
    );
  }

  return (
    <Column>
      <Panel>
        {character && <CharacterAvatar character={character} />}
        <Headline>Turno de {writer.name}</Headline>
        <p className="text-xl">Escribí tus cartas sin que nadie mire.</p>
      </Panel>
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "show-own" })}>
        <Eye />
        Escribir mis cartas
      </Button>
    </Column>
  );
}

function HandoffView({ game, dispatch }: ViewProps) {
  const giver = getGiver(game);
  const character = useGameCast(SLUG).forSeat(giver.id);
  const { title, rule } = ROUND_RULES[game.round];
  return (
    <Column>
      <Panel>
        {character && <CharacterAvatar character={character} />}
        <Headline>Turno de {giver.name}</Headline>
        <p className="text-xl font-semibold">
          Juega {getTurnTeam(game).name}. {title}.
        </p>
        <p className="text-lg">{rule}</p>
        <p className="text-lg">Quedan {game.pile.length} cartas en esta ronda.</p>
      </Panel>
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "begin-turn", now: Date.now() })}>
        <Play />
        Arrancar
      </Button>
      <Scores game={game} />
    </Column>
  );
}

function ActingView({ game, dispatch, surface }: ViewProps & { surface: GameCategory }) {
  const isPaused = game.timer.deadlineMs === null;
  const card = getCurrentCard(game) ?? "";
  return (
    <Column>
      <GameTimer
        timer={game.timer}
        onPause={() => dispatch({ type: "pause", now: Date.now() })}
        onResume={() => dispatch({ type: "resume", now: Date.now() })}
        onExpire={() => dispatch({ type: "expire", now: Date.now() })}
      />
      <p className="text-center font-semibold text-muted-foreground">{ROUND_RULES[game.round].title}</p>
      <PromptCard promptId={`${game.round}-${game.pile[0]}`} text={isPaused ? "En pausa" : card} category={surface} />
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="secondary"
          size="xl"
          disabled={isPaused || !canPass(game)}
          onClick={() => dispatch({ type: "pass", now: Date.now() })}
        >
          <SkipForward />
          Pasar
        </Button>
        <Button variant="marquee" size="xl" disabled={isPaused} onClick={() => dispatch({ type: "hit", now: Date.now() })}>
          <Check />
          Bien
        </Button>
      </div>
      <p className="text-center">Quedan {game.pile.length} cartas en esta ronda.</p>
    </Column>
  );
}

function TurnOverView({ game, dispatch }: ViewProps) {
  const playedTeam = game.teams[game.turnIndex];
  return (
    <Column>
      <Panel>
        <Headline>¡Tiempo!</Headline>
        <p className="text-xl">
          {playedTeam.name} adivinó {game.turnHits === 1 ? "1 carta" : `${game.turnHits} cartas`} en este turno.
        </p>
      </Panel>
      <Scores game={game} />
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "next-turn" })}>
        <ArrowRight />
        Siguiente turno
      </Button>
    </Column>
  );
}

function RoundOverView({ game, dispatch }: ViewProps) {
  const next = ROUND_RULES[game.round + 1];
  return (
    <Column>
      <Panel>
        <Headline>¡Se terminó la ronda {game.round}!</Headline>
        <p className="text-xl font-semibold">{next.title}.</p>
        <p className="text-lg">{next.rule}</p>
        <p className="text-lg">{getGiver(game).name} sigue con los segundos que le quedaban, con el mismo mazo.</p>
      </Panel>
      <Scores game={game} />
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "next-round", now: Date.now() })}>
        <Play />
        Seguir
      </Button>
    </Column>
  );
}

export default function TresRondasScreen() {
  const [session, dispatch] = useGameSession(sessionStore, reduceSession);
  const [cards, setCards] = useState<CardsOption>(DEFAULT_CARDS);
  const [seconds, setSeconds] = useState<SecondsOption>(DEFAULT_SECONDS);
  const [own, setOwn] = useState<OwnOption>("off");
  const [teamNames, setTeamNames] = useState<string[]>([]);
  const definition = getGameBySlug(SLUG);
  const { forSeats } = useGameCast(SLUG);
  const { game } = session;

  useMatchRecording(
    SLUG,
    game?.phase === "finished" ? "finished" : game ? "playing" : "idle",
    () => game && toMatchDraft(game),
  );

  function start(count: number) {
    dispatch({
      type: "start",
      players: createPlayers(count, getGameNames(SLUG, playerNamesStore.get(), count)),
      teamNames,
      cards,
      seconds,
      ownCards: own === "on",
    });
  }

  if (!definition) return null;

  if (game?.phase === "finished") {
    const leaders = getLeaders(game.teams);
    const winner = leaders.length === 1 ? leaders[0] : undefined;
    return (
      <GameFrame>
        <GameResults
          title={winner ? `¡Ganó ${winner.name}!` : "¡Empate!"}
          winners={winner ? forSeats(winner.playerIds) : []}
          tied={winner ? [] : forSeats(leaders.flatMap((team) => team.playerIds))}
          losers={winner ? forSeats(game.teams.filter((team) => team.id !== winner.id).flatMap((team) => team.playerIds)) : []}
          onPlayAgain={() => dispatch({ type: "end" })}
        >
          <Scores game={game} />
        </GameResults>
      </GameFrame>
    );
  }

  if (game) {
    const status =
      game.phase === "own-cards" ? (
        <RoundIndicator label="Cartas propias" current={game.ownIndex + 1} total={game.players.length} />
      ) : (
        <RoundIndicator label="Ronda" current={game.round} total={ROUNDS} />
      );
    return (
      <GameFrame
        status={status}
        endDescription="Se termina esta partida y nadie gana. Las cartas que ya salieron no se repiten en la próxima."
        onEnd={() => dispatch({ type: "end" })}
      >
        {game.phase === "own-cards" && <OwnCardsView game={game} dispatch={dispatch} />}
        {game.phase === "handoff" && <HandoffView game={game} dispatch={dispatch} />}
        {game.phase === "acting" && <ActingView game={game} dispatch={dispatch} surface={definition.category} />}
        {game.phase === "turn-over" && <TurnOverView game={game} dispatch={dispatch} />}
        {game.phase === "round-over" && <RoundOverView game={game} dispatch={dispatch} />}
      </GameFrame>
    );
  }

  return (
    <GameFrame>
      <GameSetup game={definition} onStart={start}>
        {(players) => (
          <>
            <OptionGroup
              id="setup-cards"
              label="¿Cuántas cartas?"
              options={CARDS_OPTIONS}
              value={cards}
              format={String}
              onChange={setCards}
            />
            <OptionGroup
              id="setup-seconds"
              label="¿Cuánto dura cada turno?"
              options={SECONDS_OPTIONS}
              value={seconds}
              format={(option) => `${option} s`}
              onChange={setSeconds}
            />
            <OptionGroup
              id="setup-own"
              label="Cartas propias"
              options={OWN_OPTIONS}
              value={own}
              format={(option) => (option === "on" ? `Cada uno suma ${OWN_CARDS_PER_PLAYER}` : "Solo las de la app")}
              onChange={setOwn}
            />
            <TeamNamesFields names={teamNames} onChange={setTeamNames} />
            <CharacterSelector count={players} />
            <PlayerNamesFields count={players} />
          </>
        )}
      </GameSetup>
    </GameFrame>
  );
}
