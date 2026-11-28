"use client";

import { ArrowRight, Play, Trophy, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { CharacterSelector } from "@/components/characters/character-selector";
import { OptionGroup } from "@/components/design/option-group";
import { GameFrame } from "@/components/game/game-frame";
import { GameResults } from "@/components/game/game-results";
import { GameSetup } from "@/components/game/game-setup";
import { GameTimer } from "@/components/game/game-timer";
import { PlayerNamesFields } from "@/components/game/player-names-fields";
import { RoundIndicator } from "@/components/game/round-indicator";
import { Scoreboard } from "@/components/game/scoreboard";
import { TeamNamesFields } from "@/components/game/team-names-fields";
import { Button } from "@/components/ui/button";
import { getGameBySlug } from "@/content/catalog";
import type { SurveyQuestion } from "@/content/la-mayoria-manda";
import {
  DEFAULT_QUESTIONS,
  didReachFinalGoal,
  FINAL_GOAL,
  FINAL_QUESTIONS,
  FINAL_SECONDS,
  getFinalists,
  getFinalQuestion,
  getFinalStep,
  getFinalTotal,
  getMultiplier,
  getPot,
  getQuestion,
  MAX_STRIKES,
  QUESTIONS_OPTIONS,
  reduceSession,
  sessionStore,
  SLUG,
  type Action,
  type Game,
  type QuestionsOption,
} from "@/games/la-mayoria-manda/logic";
import { createPlayers, getLeaders } from "@/games/players";
import { useGameCast } from "@/hooks/use-game-cast";
import { useGameSession } from "@/hooks/use-game-session";
import { useMatchRecording } from "@/hooks/use-match-recording";
import { getGameNames, getGameSeatIdentities } from "@/lib/character-cast";
import { scoredTeamsResult } from "@/lib/match-result";
import { playerNamesStore } from "@/lib/player-names";
import { cn } from "@/lib/utils";

type ViewProps = {
  game: Game;
  dispatch: (action: Action) => void;
};

const MULTIPLIER_LABELS: Record<number, string> = { 1: "Puntos simples", 2: "Puntos dobles", 3: "Puntos triples" };

export function toMatchDraft(game: Game) {
  return scoredTeamsResult(
    SLUG,
    game.teams.map((team) => ({ id: team.id, name: team.name, seatIds: [...team.playerIds], score: team.score })),
    getGameSeatIdentities(SLUG, game.players),
  );
}

function Column({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-5 pb-4">{children}</div>;
}

function Headline({ children }: { children: ReactNode }) {
  return <h1 className="text-center font-display text-4xl leading-none text-brand-yellow">{children}</h1>;
}

function Scores({ game, highlightIndex }: { game: Game; highlightIndex?: number | null }) {
  const { forSeats } = useGameCast(SLUG);
  return (
    <Scoreboard
      label="Puntos"
      entries={game.teams.map((team, index) => ({
        id: team.id,
        name: team.name,
        characters: forSeats(team.playerIds),
        value: team.score,
        highlighted: index === highlightIndex,
      }))}
    />
  );
}

/** The host's board: every answer is visible to the host, and tapping one turns it face up. */
function Board({
  question,
  revealed,
  onReveal,
  showAll = false,
}: {
  question: SurveyQuestion;
  revealed: readonly boolean[];
  onReveal?: (index: number) => void;
  showAll?: boolean;
}) {
  return (
    <ol aria-label="Tablero" className="flex flex-col gap-2">
      {question.answers.map((answer, index) => {
        const isUp = revealed[index];
        return (
          <li key={answer.text}>
            <button
              type="button"
              disabled={!onReveal || isUp}
              onClick={() => onReveal?.(index)}
              className={cn(
                "flex min-h-13 w-full items-center gap-3 rounded-arcade-card px-4 py-2 text-left text-lg font-semibold arcade-edge outline-none focus-visible:ring-3 focus-visible:ring-ring",
                isUp ? "bg-brand-yellow text-brand-ink" : "bg-card",
                !isUp && !showAll && "text-muted-foreground",
              )}
            >
              <span className="font-display text-2xl">{index + 1}</span>
              <span className="min-w-0 flex-1">{answer.text}</span>
              <span className="font-display text-2xl">{answer.points}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Strikes({ count }: { count: number }) {
  return (
    <p role="img" aria-label={`${count} de ${MAX_STRIKES} errores`} className="flex justify-center gap-2">
      {Array.from({ length: MAX_STRIKES }, (_, index) => (
        <X key={index} aria-hidden className={cn("size-10", index < count ? "text-brand-pink" : "opacity-20")} />
      ))}
    </p>
  );
}

function QuestionHeader({ game }: { game: Game }) {
  const question = getQuestion(game);
  return (
    <div className="flex flex-col gap-2 text-center">
      <p className="font-semibold text-muted-foreground">
        Pregunta {game.questionIndex + 1} de {game.questionIds.length} · {MULTIPLIER_LABELS[getMultiplier(game)]}
      </p>
      <Headline>{question?.text}</Headline>
      <p className="text-lg">En juego: {getPot(game)} puntos</p>
    </div>
  );
}

function FaceoffView({ game, dispatch }: ViewProps) {
  const question = getQuestion(game);
  if (!question) return null;
  return (
    <Column>
      <QuestionHeader game={game} />
      <p className="text-center text-lg">
        Cara a cara: leé la pregunta. Tocá las respuestas que digan si están en el tablero. Después
        marcá qué equipo juega la pregunta.
      </p>
      <Board question={question} revealed={game.revealed} onReveal={(answerIndex) => dispatch({ type: "reveal", answerIndex })} />
      <div className="grid grid-cols-2 gap-3">
        {game.teams.map((team, index) => (
          <Button
            key={team.id}
            variant="marquee"
            size="xl"
            onClick={() => dispatch({ type: "choose-team", teamIndex: index === 0 ? 0 : 1 })}
          >
            Juega {team.name}
          </Button>
        ))}
      </div>
    </Column>
  );
}

function PlayView({ game, dispatch }: ViewProps) {
  const question = getQuestion(game);
  if (!question || game.playingIndex === null) return null;
  return (
    <Column>
      <QuestionHeader game={game} />
      <p className="text-center text-xl font-semibold">Responde {game.teams[game.playingIndex].name}</p>
      <Strikes count={game.strikes} />
      <Board question={question} revealed={game.revealed} onReveal={(answerIndex) => dispatch({ type: "reveal", answerIndex })} />
      <Button variant="secondary" size="xl" className="w-full" onClick={() => dispatch({ type: "strike" })}>
        <X />
        No está en el tablero
      </Button>
    </Column>
  );
}

function StealView({ game, dispatch }: ViewProps) {
  const question = getQuestion(game);
  if (!question || game.playingIndex === null) return null;
  const rival = game.teams[game.playingIndex === 0 ? 1 : 0];
  return (
    <Column>
      <QuestionHeader game={game} />
      <Strikes count={game.strikes} />
      <p className="text-center text-xl">
        {rival.name} tiene una sola oportunidad de robar. Si su respuesta está, tocala.
      </p>
      <Board question={question} revealed={game.revealed} onReveal={(answerIndex) => dispatch({ type: "steal", answerIndex })} />
      <Button variant="secondary" size="xl" className="w-full" onClick={() => dispatch({ type: "steal", answerIndex: null })}>
        <X />
        No está: no roban
      </Button>
    </Column>
  );
}

function QuestionOverView({ game, dispatch }: ViewProps) {
  const question = getQuestion(game);
  if (!question) return null;
  const winner = game.lastWinnerIndex === null ? undefined : game.teams[game.lastWinnerIndex];
  const isLast = game.questionIndex === game.questionIds.length - 1;
  return (
    <Column>
      <Headline>
        {winner ? `${winner.name} suma ${game.lastPoints}` : "Nadie suma"}
      </Headline>
      <Board question={question} revealed={game.revealed} showAll />
      <Scores game={game} highlightIndex={game.lastWinnerIndex} />
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "next-question" })}>
        {isLast ? <Trophy /> : <ArrowRight />}
        {isLast ? "Terminar" : "Siguiente pregunta"}
      </Button>
    </Column>
  );
}

function FinalIntroView({ game, dispatch }: ViewProps) {
  const finalists = getFinalists(game);
  const finalist = finalists[game.finalPlayer];
  const isFirst = game.phase === "final-intro";
  return (
    <Column>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-arcade-panel bg-card p-6 text-center arcade-edge">
        <Headline>{isFirst ? "Ronda final" : `Turno de ${finalist?.name}`}</Headline>
        <p className="text-xl">
          {isFirst
            ? `${finalists.map((player) => player.name).join(" y ")} responden ${FINAL_QUESTIONS} preguntas rápidas. Entre los dos tienen que sumar ${FINAL_GOAL} puntos.`
            : `${finalist?.name} no escuchó las respuestas de ${finalists[0]?.name}. Si repite una, pedile otra.`}
        </p>
        <p className="text-lg">
          {isFirst ? `Empieza ${finalist?.name}, con ${FINAL_SECONDS[0]} segundos.` : `Tiene ${FINAL_SECONDS[1]} segundos.`}
        </p>
      </div>
      <Button variant="marquee" size="xl" className="w-full" onClick={() => dispatch({ type: "begin-final", now: Date.now() })}>
        <Play />
        Arrancar
      </Button>
    </Column>
  );
}

function FinalView({ game, dispatch }: ViewProps) {
  const step = getFinalStep(game);
  const question = getFinalQuestion(game, step);
  const finalist = getFinalists(game)[game.finalPlayer];
  const isPaused = game.timer.deadlineMs === null;
  const repeated = game.finalPlayer === 1 ? game.finalAnswers[0][step] : null;
  if (!question) return null;
  return (
    <Column>
      <GameTimer
        timer={game.timer}
        onPause={() => dispatch({ type: "pause", now: Date.now() })}
        onResume={() => dispatch({ type: "resume", now: Date.now() })}
        onExpire={() => dispatch({ type: "final-expire", now: Date.now() })}
      />
      <p className="text-center font-semibold text-muted-foreground">
        {finalist?.name} · Pregunta {step + 1} de {FINAL_QUESTIONS} · Llevan {getFinalTotal(game)}
      </p>
      <Headline>{question.text}</Headline>
      <ol aria-label="Respuestas" className="flex flex-col gap-2">
        {question.answers.map((answer, index) => (
          <li key={answer.text}>
            <button
              type="button"
              disabled={isPaused || repeated === index}
              onClick={() => dispatch({ type: "final-answer", answerIndex: index, now: Date.now() })}
              className="flex min-h-13 w-full items-center gap-3 rounded-arcade-card bg-card px-4 py-2 text-left text-lg font-semibold arcade-edge outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40"
            >
              <span className="min-w-0 flex-1">{answer.text}</span>
              <span className="font-display text-2xl">{answer.points}</span>
            </button>
          </li>
        ))}
      </ol>
      <Button
        variant="secondary"
        size="xl"
        className="w-full"
        disabled={isPaused}
        onClick={() => dispatch({ type: "final-answer", answerIndex: null, now: Date.now() })}
      >
        <X />
        No está o pasa
      </Button>
    </Column>
  );
}

function FinalResults({ game, dispatch }: ViewProps) {
  const { forSeats } = useGameCast(SLUG);
  const leaders = getLeaders(game.teams);
  const winner = leaders.length === 1 ? leaders[0] : undefined;
  const playedFinal = game.finalAnswers[1].length === FINAL_QUESTIONS;
  return (
    <GameResults
      title={winner ? `¡Ganó ${winner.name}!` : "¡Empate!"}
      winners={winner ? forSeats(winner.playerIds) : []}
      tied={winner ? [] : forSeats(leaders.flatMap((team) => team.playerIds))}
      losers={winner ? forSeats(game.teams.filter((team) => team.id !== winner.id).flatMap((team) => team.playerIds)) : []}
      onPlayAgain={() => dispatch({ type: "end" })}
    >
      <div className="flex flex-col gap-3">
        {playedFinal && (
          <p>
            En la ronda final sumaron {getFinalTotal(game)} de {FINAL_GOAL}.{" "}
            {didReachFinalGoal(game) ? "¡Lo lograron!" : "No llegaron."}
          </p>
        )}
        <Scores game={game} highlightIndex={winner ? game.teams.indexOf(winner) : null} />
      </div>
    </GameResults>
  );
}

export default function LaMayoriaMandaScreen() {
  const [session, dispatch] = useGameSession(sessionStore, reduceSession);
  const [questions, setQuestions] = useState<QuestionsOption>(DEFAULT_QUESTIONS);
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
      teamNames,
      questions,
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
    const isFinal = game.phase === "final" || game.phase === "final-intro" || game.phase === "final-switch";
    return (
      <GameFrame
        status={
          isFinal ? (
            <RoundIndicator label="Final" current={getFinalTotal(game)} total={FINAL_GOAL} />
          ) : (
            <RoundIndicator label="Pregunta" current={game.questionIndex + 1} total={game.questionIds.length} />
          )
        }
        endDescription="Se termina esta partida y nadie gana. Las preguntas que ya salieron no se repiten en la próxima."
        onEnd={() => dispatch({ type: "end" })}
      >
        {game.phase === "faceoff" && <FaceoffView game={game} dispatch={dispatch} />}
        {game.phase === "play" && <PlayView game={game} dispatch={dispatch} />}
        {game.phase === "steal" && <StealView game={game} dispatch={dispatch} />}
        {game.phase === "question-over" && <QuestionOverView game={game} dispatch={dispatch} />}
        {(game.phase === "final-intro" || game.phase === "final-switch") && (
          <FinalIntroView game={game} dispatch={dispatch} />
        )}
        {game.phase === "final" && <FinalView game={game} dispatch={dispatch} />}
      </GameFrame>
    );
  }

  return (
    <GameFrame>
      <GameSetup game={definition} onStart={start}>
        {(players) => (
          <>
            <OptionGroup
              id="setup-questions"
              label="¿Cuántas preguntas?"
              options={QUESTIONS_OPTIONS}
              value={questions}
              format={String}
              onChange={setQuestions}
            />
            <p className="text-muted-foreground">
              Elijan un conductor: sostiene el celular, lee las preguntas y no juega. No lo cuenten
              entre los jugadores.
            </p>
            <TeamNamesFields names={teamNames} onChange={setTeamNames} />
            <CharacterSelector count={players} />
            <PlayerNamesFields count={players} />
          </>
        )}
      </GameSetup>
    </GameFrame>
  );
}
