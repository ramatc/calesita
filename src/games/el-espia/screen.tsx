"use client";

import { useState } from "react";

import { CharacterSelector } from "@/components/characters/character-selector";
import { OptionGroup } from "@/components/design/option-group";
import { GameFrame } from "@/components/game/game-frame";
import { GameResults } from "@/components/game/game-results";
import { GameSetup } from "@/components/game/game-setup";
import { PlayerNamesFields } from "@/components/game/player-names-fields";
import { RoundIndicator } from "@/components/game/round-indicator";
import { Button } from "@/components/ui/button";
import { getGameBySlug } from "@/content/catalog";
import { getLocation } from "@/content/el-espia";
import {
  DEFAULT_MINUTES,
  didGroupWin,
  getLocationName,
  getSpies,
  MINUTES_OPTIONS,
  reduceSession,
  sessionStore,
  SLUG,
  TWO_SPIES_FROM,
  type Action,
  type Game,
  type MinutesOption,
  type Outcome,
} from "@/games/el-espia/logic";
import { AccuseView, GuessView, QuestionsView, RevealView } from "@/games/el-espia/play-views";
import { createPlayers } from "@/games/players";
import { useGameCast } from "@/hooks/use-game-cast";
import { useGameSession } from "@/hooks/use-game-session";
import { useMatchRecording } from "@/hooks/use-match-recording";
import { getGameNames, getGameSeatIdentities } from "@/lib/character-cast";
import { decidedResult } from "@/lib/match-result";
import { playerNamesStore } from "@/lib/player-names";

const ROLE_OPTIONS = ["on", "off"] as const;
type RoleOption = (typeof ROLE_OPTIONS)[number];

const TITLES: Record<Outcome, string> = {
  caught: "¡Atraparon al espía!",
  "innocent-accused": "¡Acusaron a un inocente!",
  "spy-guessed": "¡El espía adivinó el lugar!",
  "spy-missed": "¡El espía se equivocó!",
  timeout: "¡Se acabó el tiempo!",
};

function getGroupIds(game: Game) {
  return game.players.filter((player) => !game.spyIds.includes(player.id)).map((player) => player.id);
}

/** Two sides: the group and the spies. The outcome already says which one won. */
export function toMatchDraft(game: Game) {
  const groupIds = getGroupIds(game);
  const groupWon = didGroupWin(game);
  return decidedResult(
    SLUG,
    getGameSeatIdentities(SLUG, game.players),
    groupWon ? groupIds : game.spyIds,
    [
      { id: "group", name: "Grupo", seatIds: groupIds },
      { id: "spies", name: "Espías", seatIds: [...game.spyIds] },
    ],
    [groupWon ? "group" : "spies"],
  );
}

function getDetail(game: Game) {
  const target = game.players.find((player) => player.id === game.resultTargetId);
  switch (game.outcome) {
    case "caught":
      return `Acusaron a ${target?.name}, que era espía.`;
    case "innocent-accused":
      return `Acusaron a ${target?.name}, que no era espía.`;
    case "spy-missed":
      return `Dijo ${getLocation(game.resultTargetId ?? "")?.name}.`;
    default:
      return null;
  }
}

function FinalResults({ game, dispatch }: { game: Game; dispatch: (action: Action) => void }) {
  const { forSeats } = useGameCast(SLUG);
  const groupWon = didGroupWin(game);
  const groupIds = getGroupIds(game);
  const spies = getSpies(game);
  const detail = getDetail(game);

  return (
    <GameResults
      title={game.outcome ? TITLES[game.outcome] : "¡Se terminó!"}
      winners={forSeats(groupWon ? groupIds : game.spyIds)}
      losers={forSeats(groupWon ? game.spyIds : groupIds)}
      onPlayAgain={() => dispatch({ type: "play-again" })}
    >
      <div className="flex flex-col gap-3">
        <p>
          {groupWon ? "Gana el grupo." : spies.length > 1 ? "Ganan los espías." : "Gana el espía."}
          {detail && ` ${detail}`}
        </p>
        <p>
          {spies.length > 1 ? "Los espías eran " : "El espía era "}
          <strong>{spies.map((spy) => spy.name).join(" y ")}</strong>. Estaban en{" "}
          <strong>{getLocationName(game)}</strong>.
        </p>
        <Button variant="ghost" size="xl" className="w-full" onClick={() => dispatch({ type: "end" })}>
          Cambiar jugadores
        </Button>
      </div>
    </GameResults>
  );
}

export default function ElEspiaScreen() {
  const [session, dispatch] = useGameSession(sessionStore, reduceSession);
  const [minutes, setMinutes] = useState<MinutesOption>(DEFAULT_MINUTES);
  const [roles, setRoles] = useState<RoleOption>("on");
  const definition = getGameBySlug(SLUG);
  const { game } = session;

  useMatchRecording(
    SLUG,
    game?.phase === "result" ? "finished" : game ? "playing" : "idle",
    () => game && toMatchDraft(game),
  );

  function start(count: number) {
    dispatch({
      type: "start",
      players: createPlayers(count, getGameNames(SLUG, playerNamesStore.get(), count)),
      minutes,
      showRoles: roles === "on",
    });
  }

  if (!definition) return null;

  if (game?.phase === "result") {
    return (
      <GameFrame>
        <FinalResults game={game} dispatch={dispatch} />
      </GameFrame>
    );
  }

  if (game) {
    const status =
      game.phase === "reveal" ? (
        <RoundIndicator label="Carta" current={game.revealIndex + 1} total={game.players.length} />
      ) : (
        <RoundIndicator label="Jugadores" current={game.players.length} />
      );

    return (
      <GameFrame
        status={status}
        endDescription="Se termina esta partida sin revelar al espía. Los lugares que ya salieron no se repiten en la próxima."
        onEnd={() => dispatch({ type: "end" })}
      >
        {game.phase === "reveal" && (
          <RevealView game={game} dispatch={dispatch} surface={definition.category} />
        )}
        {game.phase === "questions" && <QuestionsView game={game} dispatch={dispatch} />}
        {game.phase === "accuse" && <AccuseView game={game} dispatch={dispatch} />}
        {game.phase === "guess" && <GuessView game={game} dispatch={dispatch} />}
      </GameFrame>
    );
  }

  return (
    <GameFrame>
      <GameSetup game={definition} onStart={start}>
        {(players) => (
          <>
            <OptionGroup
              id="setup-minutes"
              label="¿Cuánto dura la ronda?"
              options={MINUTES_OPTIONS}
              value={minutes}
              format={(option) => `${option} min`}
              onChange={setMinutes}
            />
            <OptionGroup
              id="setup-roles"
              label="Personajes en las cartas"
              options={ROLE_OPTIONS}
              value={roles}
              format={(option) => (option === "on" ? "Con personajes" : "Solo el lugar")}
              onChange={setRoles}
            />
            {players >= TWO_SPIES_FROM && (
              <p className="text-muted-foreground">Desde 9 jugadores hay dos espías.</p>
            )}
            <CharacterSelector count={players} />
            <PlayerNamesFields count={players} />
          </>
        )}
      </GameSetup>
    </GameFrame>
  );
}
