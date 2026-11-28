"use client";

import { ArrowRight, Check, Eye, EyeOff, SkipForward, Trophy, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { CharacterAvatar } from "@/components/characters/character-avatar";
import { CharacterSelector } from "@/components/characters/character-selector";
import { OptionGroup } from "@/components/design/option-group";
import { GameFrame } from "@/components/game/game-frame";
import { GameResults } from "@/components/game/game-results";
import { GameSetup } from "@/components/game/game-setup";
import { PlayerNamesFields } from "@/components/game/player-names-fields";
import { PromptCard } from "@/components/game/prompt-card";
import { RoundIndicator } from "@/components/game/round-indicator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getGameBySlug } from "@/content/catalog";
import { createPlayers } from "@/games/players";
import {
  CARDS_OPTIONS,
  DEFAULT_CARDS,
  getCluesPerWriter,
  getCurrentWriter,
  getGuesser,
  getScoreMessage,
  getSurvivingClues,
  getWord,
  getWriters,
  isLastWriter,
  isValidClue,
  MAX_CLUE_LENGTH,
  reduceSession,
  sessionStore,
  SLUG,
  type Action,
  type CardsOption,
  type Game,
  type Outcome,
} from "@/games/una-sola-pista/logic";
import { useGameCast } from "@/hooks/use-game-cast";
import { useGameSession } from "@/hooks/use-game-session";
import { useMatchRecording } from "@/hooks/use-match-recording";
import { getGameNames, getGameSeatIdentities } from "@/lib/character-cast";
import { socialResult } from "@/lib/match-result";
import { playerNamesStore } from "@/lib/player-names";
import { cn } from "@/lib/utils";
import type { GameCategory } from "@/types/game";

type ViewProps = {
  game: Game;
  dispatch: (action: Action) => void;
};

const OUTCOME_TITLES: Record<Outcome, string> = {
  right: "¡Adivinó!",
  wrong: "Se equivocó",
  pass: "Pasó",
};

const OUTCOME_DETAILS: Record<Outcome, string> = {
  right: "Suman una carta.",
  wrong: "Pierden esta carta y la siguiente del mazo.",
  pass: "Pierden esta carta.",
};

/** Everyone plays together against the game. */
export function toMatchDraft(game: Game) {
  return socialResult(SLUG, getGameSeatIdentities(SLUG, game.players));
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

function HandoffView({ game, dispatch }: ViewProps) {
  const guesser = getGuesser(game);
  const character = useGameCast(SLUG).forSeat(guesser.id);
  return (
    <Column>
      <Panel>
        {character && <CharacterAvatar character={character} />}
        <Headline>Adivina {guesser.name}</Headline>
        <p className="text-xl">
          Pasale el celular a {getWriters(game)[0].name} y tapate los ojos hasta que te avisen.
        </p>
      </Panel>
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "begin-clues" })}>
        <ArrowRight />
        Empezar las pistas
      </Button>
    </Column>
  );
}

function ClueForm({ game, dispatch, surface }: ViewProps & { surface: GameCategory }) {
  const count = getCluesPerWriter(game.players.length);
  const [texts, setTexts] = useState<string[]>(() => Array.from({ length: count }, () => ""));
  const word = getWord(game);
  const writer = getCurrentWriter(game);
  const allValid = texts.every((text) => isValidClue(text, word));

  return (
    <Column>
      <p className="text-center text-lg font-semibold text-muted-foreground">
        {writer.name}, la palabra secreta es
      </p>
      <PromptCard promptId={game.wordId} text={word} category={surface} />
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (allValid) dispatch({ type: "submit-clues", texts });
        }}
      >
        {texts.map((text, index) => (
          <Input
            key={index}
            aria-label={count === 1 ? "Tu pista" : `Pista ${index + 1}`}
            placeholder={count === 1 ? "Tu pista" : `Pista ${index + 1}`}
            className="h-14 text-xl"
            maxLength={MAX_CLUE_LENGTH}
            autoComplete="off"
            autoCapitalize="none"
            value={text}
            onChange={(event) =>
              setTexts(texts.map((item, position) => (position === index ? event.target.value : item)))
            }
          />
        ))}
        <p className="text-center">
          Una sola palabra. No vale la palabra secreta, ni una de la misma familia, ni traducirla.
        </p>
        <Button type="submit" variant="marquee" size="xl" className="w-full" disabled={!allValid}>
          <EyeOff />
          Ocultar y guardar
        </Button>
      </form>
    </Column>
  );
}

function WriteView({ game, dispatch, surface }: ViewProps & { surface: GameCategory }) {
  const writer = getCurrentWriter(game);
  const character = useGameCast(SLUG).forSeat(writer.id);

  if (game.writeStep === "writing") {
    return <ClueForm key={writer.id} game={game} dispatch={dispatch} surface={surface} />;
  }

  if (game.writeStep === "done") {
    const isLast = isLastWriter(game);
    return (
      <Column>
        <Panel>
          <Headline>Pista guardada</Headline>
          <p className="text-xl">
            {isLast
              ? `${writer.name}, ahora revisás las pistas. Que ${getGuesser(game).name} no mire.`
              : `Pasale el celular a ${getWriters(game)[game.writerIndex + 1].name}.`}
          </p>
        </Panel>
        <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "pass-device" })}>
          <ArrowRight />
          {isLast ? "Revisar las pistas" : "Pasar al siguiente"}
        </Button>
      </Column>
    );
  }

  return (
    <Column>
      <Panel>
        {character && <CharacterAvatar character={character} />}
        <Headline>Turno de {writer.name}</Headline>
        <p className="text-xl">Fijate que {getGuesser(game).name} no esté mirando.</p>
      </Panel>
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "show-word" })}>
        <Eye />
        Ver la palabra
      </Button>
    </Column>
  );
}

function ReviewView({ game, dispatch }: ViewProps) {
  const guesser = getGuesser(game);
  return (
    <Column>
      <div className="flex flex-col gap-2 text-center">
        <Headline>Revisá las pistas</Headline>
        <p className="text-xl">
          La palabra es <strong>{getWord(game)}</strong>. Las repetidas ya se borraron. Tocá las que
          sean muy parecidas para borrarlas también.
        </p>
      </div>
      <ul aria-label="Pistas" className="grid gap-2 sm:grid-cols-2">
        {game.clues.map((clue, index) => {
          const removed = clue.duplicate || clue.struck;
          return (
            <li key={index}>
              <button
                type="button"
                aria-pressed={clue.struck}
                disabled={clue.duplicate}
                onClick={() => dispatch({ type: "toggle-strike", index })}
                className={cn(
                  "flex min-h-14 w-full items-center justify-between gap-3 rounded-arcade-card bg-card px-4 py-3 text-left text-xl font-semibold arcade-edge outline-none focus-visible:ring-3 focus-visible:ring-ring",
                  removed && "opacity-50",
                )}
              >
                <span className={cn("min-w-0 truncate", removed && "line-through")}>{clue.text}</span>
                <span className="text-sm text-muted-foreground">
                  {clue.duplicate ? "Repetida" : clue.struck ? "Borrada" : ""}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "finish-review" })}>
        <ArrowRight />
        Listo, pasale el celular a {guesser.name}
      </Button>
    </Column>
  );
}

function GuessView({ game, dispatch }: ViewProps) {
  const clues = getSurvivingClues(game);
  return (
    <Column>
      <div className="flex flex-col gap-2 text-center">
        <Headline>{getGuesser(game).name}, adiviná</Headline>
        <p className="text-xl">Tenés un solo intento. Decilo en voz alta, o pasá.</p>
      </div>
      {clues.length > 0 ? (
        <ul aria-label="Pistas" className="flex flex-wrap justify-center gap-3">
          {clues.map((clue, index) => (
            <li key={index} className="rounded-arcade-card bg-card px-5 py-3 font-display text-3xl arcade-edge">
              {clue.text}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-center text-xl">No sobrevivió ninguna pista. ¡Suerte!</p>
      )}
      <div className="flex flex-col gap-3">
        <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "judge", outcome: "right" })}>
          <Check />
          Acertó
        </Button>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" size="xl" onClick={() => dispatch({ type: "judge", outcome: "wrong" })}>
            <X />
            Se equivocó
          </Button>
          <Button variant="secondary" size="xl" onClick={() => dispatch({ type: "judge", outcome: "pass" })}>
            <SkipForward />
            Pasó
          </Button>
        </div>
      </div>
    </Column>
  );
}

function OutcomeView({ game, dispatch }: ViewProps) {
  const outcome = game.lastOutcome ?? "pass";
  const isLast = game.cardsLeft === 0;
  return (
    <Column>
      <Panel>
        <Headline>{OUTCOME_TITLES[outcome]}</Headline>
        <p className="text-xl">
          La palabra era <strong>{getWord(game)}</strong>. {OUTCOME_DETAILS[outcome]}
        </p>
        <p className="text-lg">
          Llevan {game.score} de {game.totalCards}. {isLast ? "No quedan cartas." : `Quedan ${game.cardsLeft}.`}
        </p>
      </Panel>
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "next-card" })}>
        {isLast ? <Trophy /> : <ArrowRight />}
        {isLast ? "Ver resultados" : "Siguiente carta"}
      </Button>
    </Column>
  );
}

export default function UnaSolaPistaScreen() {
  const [session, dispatch] = useGameSession(sessionStore, reduceSession);
  const [cards, setCards] = useState<CardsOption>(DEFAULT_CARDS);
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
      cards,
    });
  }

  if (!definition) return null;

  if (game?.phase === "finished") {
    return (
      <GameFrame>
        <GameResults
          title={`¡Lograron ${game.score} de ${game.totalCards}!`}
          winners={forSeats(game.players.map((player) => player.id))}
          onPlayAgain={() => dispatch({ type: "start", players: game.players, cards: game.totalCards })}
        >
          <p>{getScoreMessage(game.score, game.totalCards)}</p>
          <Button variant="ghost" size="xl" className="w-full" onClick={() => dispatch({ type: "end" })}>
            Cambiar jugadores
          </Button>
        </GameResults>
      </GameFrame>
    );
  }

  if (game) {
    return (
      <GameFrame
        status={<RoundIndicator label="Aciertos" current={game.score} total={game.totalCards} />}
        endDescription="Se termina esta partida sin contar el puntaje. Las palabras que ya salieron no se repiten en la próxima."
        onEnd={() => dispatch({ type: "end" })}
      >
        {game.phase === "handoff" && <HandoffView game={game} dispatch={dispatch} />}
        {game.phase === "write" && <WriteView game={game} dispatch={dispatch} surface={definition.category} />}
        {game.phase === "review" && <ReviewView game={game} dispatch={dispatch} />}
        {game.phase === "guess" && <GuessView game={game} dispatch={dispatch} />}
        {game.phase === "outcome" && <OutcomeView game={game} dispatch={dispatch} />}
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
            {players === 3 && <p className="text-muted-foreground">Con 3 jugadores, cada uno da 2 pistas.</p>}
            <CharacterSelector count={players} />
            <PlayerNamesFields count={players} />
          </>
        )}
      </GameSetup>
    </GameFrame>
  );
}
