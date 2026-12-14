"use client";

import { Trophy, UserRound } from "lucide-react";
import Link from "next/link";

import { getQuinta } from "@/content/quintas";
import type { Participant } from "@/lib/participants";
import { countVoters, MAX_FAVORITES, ranking, type VotesState } from "@/lib/quintas/votes";
import { cn } from "@/lib/utils";

import { ParticipantDot, VoterStack } from "./primitives";

export function GroupVotes({
  participants,
  votes,
  voter,
  onSelectVoter,
  onDetails,
}: {
  participants: readonly Participant[];
  votes: VotesState;
  voter: Participant | null;
  onSelectVoter: (id: string | null) => void;
  onDetails: (id: string) => void;
}) {
  const presentIds = participants.map((participant) => participant.id);
  const voted = countVoters(votes, presentIds);
  const board = ranking(votes, presentIds);
  const byId = new Map(participants.map((participant) => [participant.id, participant]));
  const myVotes = voter ? votes.favorites[voter.id] ?? [] : [];

  return (
    <section aria-labelledby="votes-title" className="surface-light arcade-edge flex flex-col gap-5 rounded-arcade-card p-5 shadow-arcade">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="votes-title" className="font-display text-4xl leading-none">Votación del grupo</h2>
          <p className="text-arcade-muted">Cada uno elige hasta {MAX_FAVORITES} favoritas. Se guarda en este dispositivo: pásense el celu.</p>
        </div>
        {participants.length > 0 && (
          <p className="rounded-full border-2 border-arcade-ink bg-arcade-yellow px-3 py-1 font-bold" data-tabular>
            Votaron {voted} de {participants.length} · faltan {participants.length - voted}
          </p>
        )}
      </div>

      {participants.length === 0 ? (
        <div className="flex flex-col items-start gap-2 rounded-arcade-control border-2 border-dashed border-arcade-ink/30 p-4">
          <p className="font-semibold">Todavía no hay integrantes cargados.</p>
          <p className="text-sm text-arcade-muted">Sumá a la ronda desde el selector de jugadores de arriba (o desde La barra) y después vuelvan a votar acá.</p>
          <Link href="/" className="font-bold underline">Ir al inicio</Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-1.5 text-sm font-bold"><UserRound className="size-4" aria-hidden /> ¿Quién vota ahora?</p>
          <div role="radiogroup" aria-label="Quién vota" className="flex gap-2 overflow-x-auto pb-1">
            {participants.map((participant) => {
              const selected = voter?.id === participant.id;
              const count = (votes.favorites[participant.id] ?? []).length;
              return (
                <button
                  key={participant.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onSelectVoter(selected ? null : participant.id)}
                  className={cn(
                    "flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 border-arcade-ink py-1 pr-3.5 pl-1 font-semibold transition-colors",
                    selected ? "bg-arcade-violet text-white" : "bg-white hover:bg-arcade-cream",
                  )}
                >
                  <ParticipantDot participant={participant} />
                  {participant.name}
                  <span className={cn("text-xs", selected ? "text-white/80" : "text-arcade-muted")}>{count}/{MAX_FAVORITES}</span>
                </button>
              );
            })}
          </div>
          {voter && (
            <p className="text-sm text-arcade-muted" aria-live="polite">
              {voter.name}: {myVotes.length === 0 ? "tocá el corazón de tus favoritas." : `votaste ${myVotes.map((id) => getQuinta(id)?.name).join(" y ")}.`}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-bold tracking-wide text-arcade-muted uppercase"><Trophy className="size-4" aria-hidden /> Ranking</h3>
        {board.length === 0 ? (
          <p className="text-arcade-muted">Sin votos todavía.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {board.map(({ quintaId, voters }, index) => (
              <li key={quintaId}>
                <button type="button" onClick={() => onDetails(quintaId)} className="flex w-full items-center gap-3 rounded-arcade-control border-2 border-arcade-ink/15 bg-white/70 px-3 py-2 text-left transition-colors hover:border-arcade-ink">
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-arcade-ink font-bold", index === 0 ? "bg-arcade-yellow" : "bg-white")}>{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{getQuinta(quintaId)?.name ?? quintaId}</span>
                  <VoterStack voters={voters.flatMap((id) => byId.get(id) ?? [])} />
                  <span className="w-14 text-right text-sm font-bold" data-tabular>{voters.length} {voters.length === 1 ? "voto" : "votos"}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
