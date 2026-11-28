"use client";

import { ArrowRight, Eye, EyeOff, Gavel, MapPin, Undo2, UserSearch } from "lucide-react";
import type { ReactNode } from "react";

import { CharacterAvatar } from "@/components/characters/character-avatar";
import { GameTimer } from "@/components/game/game-timer";
import { PromptCard } from "@/components/game/prompt-card";
import { Button } from "@/components/ui/button";
import { getLocation } from "@/content/el-espia";
import {
  canAccuse,
  getCardFor,
  getFirstAsker,
  getRevealPlayer,
  isLastReveal,
  isSpy,
  SLUG,
  type Action,
  type Game,
} from "@/games/el-espia/logic";
import type { Player } from "@/games/players";
import { useGameCast } from "@/hooks/use-game-cast";
import type { GameCategory } from "@/types/game";

type ViewProps = {
  game: Game;
  dispatch: (action: Action) => void;
};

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

function ViewColumn({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 pb-4">{children}</div>;
}

const CHOICE_CLASS =
  "flex min-h-14 w-full items-center gap-3 rounded-arcade-card bg-card px-4 py-3 text-left text-lg font-semibold arcade-edge transition-transform outline-none focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.98] disabled:opacity-40";

function PlayerChoices({
  label,
  players,
  isDisabled = () => false,
  onChoose,
}: {
  label: string;
  players: readonly Player[];
  isDisabled?: (player: Player) => boolean;
  onChoose: (player: Player) => void;
}) {
  const { forSeat } = useGameCast(SLUG);
  return (
    <ul aria-label={label} className="grid gap-2 sm:grid-cols-2">
      {players.map((player) => {
        const character = forSeat(player.id);
        return (
          <li key={player.id}>
            <button
              type="button"
              disabled={isDisabled(player)}
              onClick={() => onChoose(player)}
              className={CHOICE_CLASS}
            >
              {character && <CharacterAvatar character={character} size="sm" />}
              <span className="min-w-0 truncate">{player.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Same Revelar, Ocultar, Pasar flow as El infiltrado: a card never shows twice. */
export function RevealView({ game, dispatch, surface }: ViewProps & { surface: GameCategory }) {
  const player = getRevealPlayer(game);
  const nextPlayer = game.players[game.revealIndex + 1];
  const character = useGameCast(SLUG).forSeat(player.id);

  if (game.revealStep === "revealed") {
    const card = getCardFor(game, player.id);
    return (
      <ViewColumn>
        <p className="text-center text-lg font-semibold text-muted-foreground">
          {player.name}, {card ? "están en" : "sos"}
        </p>
        <PromptCard
          promptId={`card-${game.revealIndex}`}
          text={card ? card.place : "El espía"}
          category={surface}
        />
        <p className="text-center text-lg">
          {card
            ? card.role
              ? `Tu personaje: ${card.role}.`
              : "Que no se te escape el lugar."
            : "No sabés dónde están. Escuchá bien y no te delates."}
        </p>
        <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "hide" })}>
          <EyeOff />
          Ocultar
        </Button>
      </ViewColumn>
    );
  }

  if (game.revealStep === "hidden") {
    const isLast = isLastReveal(game);
    return (
      <ViewColumn>
        <Panel>
          <span className="flex size-16 items-center justify-center rounded-full bg-brand-yellow text-brand-ink">
            <EyeOff aria-hidden="true" className="size-8" />
          </span>
          <Headline>Carta tapada</Headline>
          <p className="text-xl">
            {isLast
              ? "Ya vieron todos. Dejen el celular en el medio de la ronda."
              : `Pasale el celular a ${nextPlayer?.name}.`}
          </p>
        </Panel>
        <Button
          variant="marquee"
          size="xl"
          className="w-full"
          onClick={() => dispatch({ type: "pass", now: Date.now() })}
        >
          <ArrowRight />
          {isLast ? "Arrancar el reloj" : "Pasar al siguiente"}
        </Button>
      </ViewColumn>
    );
  }

  return (
    <ViewColumn>
      <Panel>
        {character && <CharacterAvatar character={character} />}
        <Headline>Turno de {player.name}</Headline>
        <p className="text-xl">Agarrá el celular y fijate que nadie más esté mirando la pantalla.</p>
      </Panel>
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "reveal" })}>
        <Eye />
        Revelar
      </Button>
    </ViewColumn>
  );
}

export function QuestionsView({ game, dispatch }: ViewProps) {
  const anyoneCanAccuse = game.players.some((player) => canAccuse(game, player.id));
  return (
    <ViewColumn>
      <GameTimer
        timer={game.timer}
        onPause={() => dispatch({ type: "pause", now: Date.now() })}
        onResume={() => dispatch({ type: "resume", now: Date.now() })}
        onExpire={() => dispatch({ type: "timeout", now: Date.now() })}
      />
      <Panel>
        <Headline>Ronda de preguntas</Headline>
        <p className="text-xl">
          Empieza {getFirstAsker(game).name}. El que responde pregunta después, pero no se la puede
          devolver al que le preguntó.
        </p>
        {game.spyIds.length > 1 && <p className="text-lg">Hay dos espías, y no saben quién es el otro.</p>}
      </Panel>
      <div className="flex flex-col gap-3">
        <Button
          variant="marquee"
          size="xl"
          className="w-full"
          disabled={!anyoneCanAccuse}
          onClick={() => dispatch({ type: "open-accuse", now: Date.now() })}
        >
          <Gavel />
          Acusar
        </Button>
        <Button
          variant="secondary"
          size="xl"
          className="w-full"
          onClick={() => dispatch({ type: "open-guess", now: Date.now() })}
        >
          <UserSearch />
          Soy el espía
        </Button>
      </div>
    </ViewColumn>
  );
}

function CancelButton({ dispatch, children }: Pick<ViewProps, "dispatch"> & { children: ReactNode }) {
  return (
    <Button
      variant="secondary"
      size="xl"
      className="w-full"
      onClick={() => dispatch({ type: "cancel", now: Date.now() })}
    >
      <Undo2 />
      {children}
    </Button>
  );
}

export function AccuseView({ game, dispatch }: ViewProps) {
  const accuser = game.players.find((player) => player.id === game.accuserId);

  if (!accuser) {
    return (
      <ViewColumn>
        <div className="flex flex-col gap-2 text-center">
          <Headline>¿Quién acusa?</Headline>
          <p className="text-xl">Cada uno puede acusar una sola vez por partida.</p>
        </div>
        <PlayerChoices
          label="Quién acusa"
          players={game.players}
          isDisabled={(player) => !canAccuse(game, player.id)}
          onChoose={(player) => dispatch({ type: "choose-accuser", playerId: player.id })}
        />
        <CancelButton dispatch={dispatch}>Volver a las preguntas</CancelButton>
      </ViewColumn>
    );
  }

  return (
    <ViewColumn>
      <div className="flex flex-col gap-2 text-center">
        <Headline>¿A quién acusa {accuser.name}?</Headline>
        <p className="text-xl">
          Tóquenlo solo si todos los demás están de acuerdo. Si no, vuelvan a las preguntas.
        </p>
      </div>
      <PlayerChoices
        label="Acusado"
        players={game.players.filter((player) => player.id !== accuser.id)}
        onChoose={(player) => dispatch({ type: "accuse", accusedId: player.id })}
      />
      <CancelButton dispatch={dispatch}>No están todos de acuerdo</CancelButton>
    </ViewColumn>
  );
}

/** Saying "Soy el espía" out loud already gives you away, so a wrong claim is shown as such. */
export function GuessView({ game, dispatch }: ViewProps) {
  const guesser = game.players.find((player) => player.id === game.guesserId);

  if (!guesser) {
    return (
      <ViewColumn>
        <div className="flex flex-col gap-2 text-center">
          <Headline>¿Quién sos?</Headline>
          <p className="text-xl">Tocá tu nombre para elegir el lugar.</p>
        </div>
        <PlayerChoices
          label="Quién es el espía"
          players={game.players}
          onChoose={(player) => dispatch({ type: "choose-guesser", playerId: player.id })}
        />
        <CancelButton dispatch={dispatch}>Volver a las preguntas</CancelButton>
      </ViewColumn>
    );
  }

  if (!isSpy(game, guesser.id)) {
    return (
      <ViewColumn>
        <Panel>
          <Headline>{guesser.name} no es espía</Headline>
          <p className="text-xl">Sigan con las preguntas.</p>
        </Panel>
        <CancelButton dispatch={dispatch}>Volver a las preguntas</CancelButton>
      </ViewColumn>
    );
  }

  return (
    <ViewColumn>
      <div className="flex flex-col gap-2 text-center">
        <Headline>{guesser.name} es espía</Headline>
        <p className="text-xl">¿Dónde están? Si acertás, ganás. Si no, gana el grupo.</p>
      </div>
      <ul aria-label="Lugares" className="grid gap-2 sm:grid-cols-2">
        {game.placeIds.map((id) => (
          <li key={id}>
            <button
              type="button"
              className={CHOICE_CLASS}
              onClick={() => dispatch({ type: "guess", placeId: id })}
            >
              <MapPin aria-hidden className="size-5 shrink-0" />
              <span className="min-w-0">{getLocation(id)?.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <CancelButton dispatch={dispatch}>Volver a las preguntas</CancelButton>
    </ViewColumn>
  );
}
