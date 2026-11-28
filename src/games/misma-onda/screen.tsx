"use client";

import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Trophy } from "lucide-react";
import { useState, type ReactNode } from "react";

import { CharacterAvatar } from "@/components/characters/character-avatar";
import { CharacterSelector } from "@/components/characters/character-selector";
import { OptionGroup } from "@/components/design/option-group";
import { GameFrame } from "@/components/game/game-frame";
import { GameResults } from "@/components/game/game-results";
import { GameSetup } from "@/components/game/game-setup";
import { PlayerNamesFields } from "@/components/game/player-names-fields";
import { RoundIndicator } from "@/components/game/round-indicator";
import { Scoreboard } from "@/components/game/scoreboard";
import { TeamNamesFields } from "@/components/game/team-names-fields";
import { Button } from "@/components/ui/button";
import { getGameBySlug } from "@/content/catalog";
import { getSpectrum } from "@/content/misma-onda";
import { Dial } from "@/games/misma-onda/dial";
import {
  COOP_ROUNDS,
  DEFAULT_GOAL,
  endsAfterReveal,
  getCoopRound,
  getMinPlayers,
  getPsychic,
  getRivalTeam,
  getTurnTeam,
  GOAL_OPTIONS,
  MIN_TEAM_PLAYERS,
  MODES,
  reduceSession,
  sessionStore,
  SLUG,
  type Action,
  type Game,
  type GoalOption,
  type Mode,
} from "@/games/misma-onda/logic";
import { createPlayers, getLeaders } from "@/games/players";
import { useGameCast } from "@/hooks/use-game-cast";
import { useGameSession } from "@/hooks/use-game-session";
import { useMatchRecording } from "@/hooks/use-match-recording";
import { getGameNames, getGameSeatIdentities } from "@/lib/character-cast";
import { scoredTeamsResult, socialResult } from "@/lib/match-result";
import { playerNamesStore } from "@/lib/player-names";

type ViewProps = {
  game: Game;
  dispatch: (action: Action) => void;
};

export function toMatchDraft(game: Game) {
  const seats = getGameSeatIdentities(SLUG, game.players);
  if (game.mode === "coop") return socialResult(SLUG, seats);
  return scoredTeamsResult(
    SLUG,
    game.teams.map((team) => ({ id: team.id, name: team.name, seatIds: [...team.playerIds], score: team.score })),
    seats,
  );
}

function Column({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 pb-4">{children}</div>;
}

function Headline({ children }: { children: ReactNode }) {
  return <h1 className="text-center font-display text-5xl leading-none text-brand-yellow">{children}</h1>;
}

function Scores({ game }: { game: Game }) {
  const { forSeats } = useGameCast(SLUG);
  return (
    <Scoreboard
      label="Puntos"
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

function useSpectrum(game: Game) {
  return getSpectrum(game.spectrumId) ?? { left: "", right: "" };
}

function HandoffView({ game, dispatch }: ViewProps) {
  const psychic = getPsychic(game);
  const character = useGameCast(SLUG).forSeat(psychic.id);
  return (
    <Column>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-arcade-panel bg-card p-6 text-center arcade-edge">
        {character && <CharacterAvatar character={character} />}
        <Headline>{psychic.name} es psíquico</Headline>
        <p className="text-xl">
          {game.mode === "teams" && `Juega ${getTurnTeam(game).name}. `}
          Agarrá el celular y que nadie más mire la pantalla.
        </p>
      </div>
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "show-target" })}>
        <Eye />
        Ver el objetivo
      </Button>
      <Scores game={game} />
    </Column>
  );
}

function PsychicView({ game, dispatch }: ViewProps) {
  const { left, right } = useSpectrum(game);
  return (
    <Column>
      <Dial left={left} right={right} target={game.target} />
      <p className="text-center text-xl">
        Pensá una pista: una palabra o frase que, para vos, vaya en ese punto. No puede ser un
        número ni repetir las palabras del espectro.
      </p>
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "hide-target" })}>
        <EyeOff />
        Ocultar y dar la pista
      </Button>
    </Column>
  );
}

function GuessView({ game, dispatch }: ViewProps) {
  const { left, right } = useSpectrum(game);
  const psychic = getPsychic(game);
  return (
    <Column>
      <p className="text-center text-xl">
        {psychic.name} da la pista y ya no puede hablar ni hacer caras. Debatan y muevan el dial.
      </p>
      <Dial
        left={left}
        right={right}
        dial={game.dial}
        onChange={(value) => dispatch({ type: "move-dial", value })}
      />
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "lock-dial" })}>
        <Lock />
        Fijar el dial
      </Button>
    </Column>
  );
}

function BetView({ game, dispatch }: ViewProps) {
  const { left, right } = useSpectrum(game);
  const rival = getRivalTeam(game);
  return (
    <Column>
      <p className="text-center text-xl">
        {rival?.name}: ¿el objetivo está más a la izquierda o más a la derecha del dial?
      </p>
      <Dial left={left} right={right} dial={game.dial} />
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" size="xl" onClick={() => dispatch({ type: "bet", bet: "left" })}>
          <ArrowLeft />
          Izquierda
        </Button>
        <Button variant="secondary" size="xl" onClick={() => dispatch({ type: "bet", bet: "right" })}>
          Derecha
          <ArrowRight />
        </Button>
      </div>
    </Column>
  );
}

function RevealView({ game, dispatch }: ViewProps) {
  const { left, right } = useSpectrum(game);
  const playedTeam = game.mode === "teams" ? game.teams[game.turnIndex] : undefined;
  const rival = getRivalTeam(game);
  const isLast = endsAfterReveal(game);
  return (
    <Column>
      <Headline>{game.lastPoints === 1 ? "1 punto" : `${game.lastPoints} puntos`}</Headline>
      <Dial left={left} right={right} target={game.target} dial={game.dial} />
      <p className="text-center text-xl">
        {playedTeam ? `${playedTeam.name} suma ${game.lastPoints}.` : `Suman ${game.lastPoints}.`}
        {rival && game.bet && (game.lastBetPoints > 0 ? ` ${rival.name} acertó la apuesta y suma 1.` : ` ${rival.name} no suma por la apuesta.`)}
      </p>
      <Scores game={game} />
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "next-turn" })}>
        {isLast ? <Trophy /> : <ArrowRight />}
        {isLast ? "Ver resultados" : "Siguiente turno"}
      </Button>
    </Column>
  );
}

function FinalResults({ game, dispatch, onPlayAgain }: ViewProps & { onPlayAgain: () => void }) {
  const { forSeats } = useGameCast(SLUG);

  if (game.mode === "coop") {
    return (
      <GameResults title={`¡Sumaron ${game.teams[0].score} puntos!`} onPlayAgain={onPlayAgain}>
        <p>Jugaron {COOP_ROUNDS} rondas en un solo equipo.</p>
        <Button variant="ghost" size="xl" className="w-full" onClick={() => dispatch({ type: "end" })}>
          Cambiar jugadores
        </Button>
      </GameResults>
    );
  }

  const leaders = getLeaders(game.teams);
  const winner = leaders.length === 1 ? leaders[0] : undefined;
  return (
    <GameResults
      title={winner ? `¡Ganó ${winner.name}!` : "¡Empate!"}
      winners={winner ? forSeats(winner.playerIds) : []}
      tied={winner ? [] : forSeats(leaders.flatMap((team) => team.playerIds))}
      losers={winner ? forSeats(game.teams.filter((team) => team.id !== winner.id).flatMap((team) => team.playerIds)) : []}
      onPlayAgain={onPlayAgain}
    >
      <div className="flex flex-col gap-3">
        <Scores game={game} />
        <Button variant="ghost" size="xl" className="w-full" onClick={() => dispatch({ type: "end" })}>
          Cambiar jugadores
        </Button>
      </div>
    </GameResults>
  );
}

export default function MismaOndaScreen() {
  const [session, dispatch] = useGameSession(sessionStore, reduceSession);
  const [mode, setMode] = useState<Mode>("teams");
  const [goal, setGoal] = useState<GoalOption>(DEFAULT_GOAL);
  const [teamNames, setTeamNames] = useState<string[]>([]);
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
      mode,
      goal,
      teamNames,
    });
  }

  if (!definition) return null;

  if (game?.phase === "finished") {
    return (
      <GameFrame>
        <FinalResults
          game={game}
          dispatch={dispatch}
          onPlayAgain={() =>
            dispatch({
              type: "start",
              players: game.players,
              mode: game.mode,
              goal: game.goal,
              teamNames: game.teams.map((team) => team.name),
            })
          }
        />
      </GameFrame>
    );
  }

  if (game) {
    const status =
      game.mode === "coop" ? (
        <RoundIndicator label="Ronda" current={Math.min(getCoopRound(game), COOP_ROUNDS)} total={COOP_ROUNDS} />
      ) : (
        <RoundIndicator label="Meta" current={game.goal} />
      );
    return (
      <GameFrame
        status={status}
        endDescription="Se termina esta partida y nadie gana. Los espectros que ya salieron no se repiten en la próxima."
        onEnd={() => dispatch({ type: "end" })}
      >
        {game.phase === "handoff" && <HandoffView game={game} dispatch={dispatch} />}
        {game.phase === "psychic" && <PsychicView game={game} dispatch={dispatch} />}
        {game.phase === "guess" && <GuessView game={game} dispatch={dispatch} />}
        {game.phase === "bet" && <BetView game={game} dispatch={dispatch} />}
        {game.phase === "reveal" && <RevealView game={game} dispatch={dispatch} />}
      </GameFrame>
    );
  }

  return (
    <GameFrame>
      <GameSetup game={definition} onStart={start} canStart={(players) => players >= getMinPlayers(mode)}>
        {(players) => (
          <>
            <OptionGroup
              id="setup-mode"
              label="¿Cómo juegan?"
              options={MODES}
              value={mode}
              format={(option) => (option === "teams" ? "Dos equipos" : "Todos juntos")}
              onChange={setMode}
            />
            {mode === "teams" ? (
              <>
                <OptionGroup
                  id="setup-goal"
                  label="¿A cuántos puntos?"
                  options={GOAL_OPTIONS}
                  value={goal}
                  format={String}
                  onChange={setGoal}
                />
                {players < MIN_TEAM_PLAYERS && (
                  <p className="text-brand-pink">Para jugar en equipos hacen falta al menos 4.</p>
                )}
                <TeamNamesFields names={teamNames} onChange={setTeamNames} />
              </>
            ) : (
              <p className="text-muted-foreground">
                Juegan {COOP_ROUNDS} rondas en un solo equipo y suman la mayor cantidad de puntos.
              </p>
            )}
            <CharacterSelector count={players} />
            <PlayerNamesFields count={players} />
          </>
        )}
      </GameSetup>
    </GameFrame>
  );
}
