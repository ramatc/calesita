"use client";

import { Bomb, Flame, Shuffle } from "lucide-react";
import { useState } from "react";

import { CharacterAvatar } from "@/components/characters/character-avatar";
import { CharacterSelector } from "@/components/characters/character-selector";
import { OptionGroup } from "@/components/design/option-group";
import { Disclosure } from "@/components/design/disclosure";
import { GameFrame } from "@/components/game/game-frame";
import { GameResults } from "@/components/game/game-results";
import { GameSetup } from "@/components/game/game-setup";
import { PlayerNamesFields } from "@/components/game/player-names-fields";
import { PromptCard } from "@/components/game/prompt-card";
import { RoundIndicator } from "@/components/game/round-indicator";
import { Scoreboard } from "@/components/game/scoreboard";
import { Button } from "@/components/ui/button";
import { getGameBySlug } from "@/content/catalog";
import type { Position } from "@/content/silaba-bomba";
import { formatLives, LivesHearts } from "@/games/categorias-explosivas/lives";
import { createPlayers } from "@/games/players";
import {
  DEFAULT_LEVEL,
  DEFAULT_LIVES,
  getCurrentSyllable,
  getWinner,
  LEVELS,
  LIVES_OPTIONS,
  reduceSession,
  sessionStore,
  SLUG,
  type Action,
  type Game,
  type Level,
  type LivesOption,
} from "@/games/silaba-bomba/logic";
import { unlockBombAudio, useBomb } from "@/games/silaba-bomba/use-bomb";
import { useGameCast } from "@/hooks/use-game-cast";
import { useGameSession } from "@/hooks/use-game-session";
import { useMatchRecording } from "@/hooks/use-match-recording";
import { getGameNames, getGameSeatIdentities } from "@/lib/character-cast";
import { decidedResult } from "@/lib/match-result";
import { playerNamesStore } from "@/lib/player-names";
import type { GameCategory } from "@/types/game";

const POSITION_LABELS: Record<Position, string> = {
  start: "Al principio",
  middle: "En el medio",
  end: "Al final",
};

const POSITION_HINTS: Record<Position, string> = {
  start: "La palabra tiene que empezar con la sílaba.",
  middle: "La palabra no puede empezar ni terminar con la sílaba.",
  end: "La palabra tiene que terminar con la sílaba.",
};

const LEVEL_LABELS: Record<Level, string> = {
  easy: "Fácil",
  medium: "Media",
  hard: "Difícil",
};

const LEVEL_HINTS: Record<Level, string> = {
  easy: "Solo al principio de la palabra.",
  medium: "Al principio o al final.",
  hard: "Al principio, en el medio o al final.",
};

type ViewProps = {
  game: Game;
  dispatch: (action: Action) => void;
};

/** The last one with lives wins; lives left are the score. */
export function toMatchDraft(game: Game) {
  const seats = getGameSeatIdentities(SLUG, game.players);
  const winner = getWinner(game);
  return decidedResult(
    SLUG,
    seats.map((seat, index) => ({ ...seat, score: game.players[index].lives })),
    winner ? [winner.id] : [],
  );
}

function SyllableCard({ game, surface }: { game: Game; surface: GameCategory }) {
  const syllable = getCurrentSyllable(game);
  if (!syllable) return null;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-2xl font-bold text-brand-yellow">{POSITION_LABELS[syllable.position]}</p>
      <PromptCard promptId={syllable.id} text={syllable.text.toUpperCase()} category={surface} />
      <p className="text-center text-lg">{POSITION_HINTS[syllable.position]}</p>
    </div>
  );
}

function LivesList({ game, onChoose }: ViewProps & { onChoose?: (id: string) => void }) {
  const { forSeats, forSeat } = useGameCast(SLUG);

  if (onChoose) {
    return (
      <ul aria-label="Quién tenía la bomba" className="grid gap-2 sm:grid-cols-2">
        {game.players.map((player) => {
          const character = forSeat(player.id);
          return (
            <li key={player.id}>
              <button
                type="button"
                disabled={player.lives === 0}
                onClick={() => onChoose(player.id)}
                className="flex min-h-14 w-full items-center gap-3 rounded-arcade-card bg-card px-4 py-3 text-left text-lg font-semibold arcade-edge transition-transform outline-none focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.98] disabled:opacity-40"
              >
                {character && <CharacterAvatar character={character} size="sm" />}
                <span className="min-w-0 flex-1 truncate">{player.name}</span>
                <LivesHearts lives={player.lives} maxLives={game.maxLives} />
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Disclosure summary="Vidas de todos">
      <div className="max-h-56 overflow-y-auto">
        <Scoreboard
          label="Vidas de cada jugador"
          entries={game.players.map((player) => ({
            id: player.id,
            name: player.name,
            characters: forSeats([player.id]),
            value: <LivesHearts lives={player.lives} maxLives={game.maxLives} />,
            dimmed: player.lives === 0,
          }))}
        />
      </div>
    </Disclosure>
  );
}

function BurningView({ game, dispatch, surface }: ViewProps & { surface: GameCategory }) {
  useBomb(game.explodesAtMs, () => dispatch({ type: "explode", now: Date.now() }));
  return (
    <>
      <SyllableCard game={game} surface={surface} />
      <div className="flex flex-col items-center gap-3 rounded-arcade-panel bg-card p-6 text-center arcade-edge">
        <Bomb aria-hidden className="size-16 animate-throb text-brand-pink" />
        <p className="text-xl font-semibold">
          Decí una palabra que cumpla la consigna y pasá el celular. ¡No se puede repetir!
        </p>
      </div>
    </>
  );
}

function ExplodedView({ game, dispatch }: ViewProps) {
  const loser = game.players.find((player) => player.id === game.loserId);
  const character = useGameCast(SLUG).forSeat(loser?.id ?? "");

  if (!loser) {
    return (
      <>
        <h1 className="text-center font-display text-6xl leading-none text-brand-pink">¡BUM!</h1>
        <p className="text-center text-xl">¿Quién tenía la bomba en la mano?</p>
        <LivesList game={game} dispatch={dispatch} onChoose={(playerId) => dispatch({ type: "lose-life", playerId })} />
      </>
    );
  }

  return (
    <>
      {character && <CharacterAvatar character={character} expression="sad" className="self-center" />}
      <p className="text-center text-2xl font-bold">
        {loser.lives === 0
          ? `${loser.name} quedó afuera.`
          : `${loser.name} perdió una vida. Le ${loser.lives === 1 ? "queda" : "quedan"} ${formatLives(loser.lives)}.`}
      </p>
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "next-round" })}>
        <Shuffle />
        Nueva sílaba
      </Button>
      <LivesList game={game} dispatch={dispatch} />
    </>
  );
}

function FinalResults({ game, dispatch }: ViewProps) {
  const winner = getWinner(game);
  const { forSeats } = useGameCast(SLUG);
  return (
    <GameResults
      title={winner ? `¡Ganó ${winner.name}!` : "¡Se terminó!"}
      winners={winner ? forSeats([winner.id]) : []}
      losers={forSeats(game.players.filter((player) => player.id !== winner?.id).map((player) => player.id))}
      onPlayAgain={() =>
        dispatch({ type: "start", players: game.players, lives: game.maxLives, level: game.level })
      }
    >
      {winner && <p>Terminó con {formatLives(winner.lives)} de {game.maxLives}.</p>}
      <p>{game.rounds === 1 ? "Explotó 1 bomba." : `Explotaron ${game.rounds} bombas.`}</p>
      <Button variant="ghost" size="xl" className="w-full" onClick={() => dispatch({ type: "end" })}>
        Cambiar jugadores
      </Button>
    </GameResults>
  );
}

export default function SilabaBombaScreen() {
  const [session, dispatch] = useGameSession(sessionStore, reduceSession);
  const [lives, setLives] = useState<LivesOption>(DEFAULT_LIVES);
  const [level, setLevel] = useState<Level>(DEFAULT_LEVEL);
  const definition = getGameBySlug(SLUG);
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
      lives,
      level,
    });
  }

  if (!definition) return null;

  if (game?.phase === "finished") {
    return (
      <GameFrame>
        <FinalResults game={game} dispatch={dispatch} />
      </GameFrame>
    );
  }

  if (game) {
    return (
      <GameFrame
        status={<RoundIndicator label="Bomba" current={game.rounds} />}
        endDescription="Se termina esta partida y nadie gana. Las sílabas que ya salieron no se repiten en la próxima."
        onEnd={() => dispatch({ type: "end" })}
      >
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 pb-4">
          {game.phase === "ready" && (
            <>
              <p className="text-center text-xl">
                Pásense el celular en ronda. El que lo tenga en la mano cuando explote pierde una vida.
              </p>
              <Button
                variant="marquee"
                size="xl"
                className="w-full"
                onClick={() => {
                  unlockBombAudio();
                  dispatch({ type: "light", now: Date.now() });
                }}
              >
                <Flame />
                Encender
              </Button>
              <LivesList game={game} dispatch={dispatch} />
            </>
          )}
          {game.phase === "burning" && (
            <BurningView game={game} dispatch={dispatch} surface={definition.category} />
          )}
          {game.phase === "exploded" && <ExplodedView game={game} dispatch={dispatch} />}
        </div>
      </GameFrame>
    );
  }

  return (
    <GameFrame>
      <GameSetup game={definition} onStart={start}>
        {(players) => (
          <>
            <OptionGroup
              id="setup-lives"
              label="Vidas por jugador"
              options={LIVES_OPTIONS}
              value={lives}
              format={String}
              onChange={setLives}
            />
            <OptionGroup
              id="setup-level"
              label="Dificultad"
              options={LEVELS}
              value={level}
              format={(option) => LEVEL_LABELS[option]}
              onChange={setLevel}
            />
            <p className="text-muted-foreground">{LEVEL_HINTS[level]}</p>
            <CharacterSelector count={players} />
            <PlayerNamesFields count={players} />
          </>
        )}
      </GameSetup>
    </GameFrame>
  );
}
