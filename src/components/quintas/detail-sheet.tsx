"use client";

import { Ban, CalendarCheck, ChevronLeft, ChevronRight, ExternalLink, GitCompareArrows, Heart, MapPin, PlayCircle, Send, ThumbsDown, ThumbsUp, Trash2, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState, type ReactNode } from "react";

import { TRIP } from "@/content/quintas";
import type { Participant } from "@/lib/participants";
import { distanceKm, exceedsCapacity, formatArs } from "@/lib/quintas/pricing";
import { CRITERIA } from "@/lib/quintas/score";
import { addComment, MAX_COMMENT_LENGTH, removeComment, type VotesState } from "@/lib/quintas/votes";
import { cn } from "@/lib/utils";

import { AvailabilityBadge, Known, ParticipantDot, QuintaPhoto, Rating, ScoreRing, VoterStack } from "./primitives";
import type { QuintaRow } from "./use-quintas";

const DATE = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-bold tracking-wide text-arcade-muted uppercase">{title}</h3>
      {children}
    </section>
  );
}

/** Confirmed values read plainly; pending ones are marked so nobody books on a guess. */
function Fact({ label, value }: { label: string; value: string | null }) {
  const pending = value === null || value === "Sin confirmar";
  return (
    <div className="flex flex-col rounded-arcade-control border-2 border-arcade-ink/10 bg-white/70 px-3 py-2">
      <dt className="text-xs font-semibold text-arcade-muted">{label}</dt>
      <dd className={cn("font-semibold", pending && "text-arcade-muted italic")}>
        {pending ? "Sin confirmar" : value}
      </dd>
    </div>
  );
}

function Gallery({ photos, name }: { photos: readonly string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const count = photos.length;
  const go = (step: number) => setIndex((current) => (current + step + count) % count);

  return (
    <div className="relative">
      <QuintaPhoto src={photos[index]} alt={count ? `${name}, foto ${index + 1} de ${count}` : ""} className="aspect-[16/10] w-full rounded-arcade-card border-2 border-arcade-ink" sizes="(min-width: 768px) 720px, 100vw" priority />
      {count > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label="Foto anterior" className="absolute top-1/2 left-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border-2 border-arcade-ink bg-white/90 shadow-arcade-sm">
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Foto siguiente" className="absolute top-1/2 right-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border-2 border-arcade-ink bg-white/90 shadow-arcade-sm">
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
            {photos.map((photo, photoIndex) => (
              <button
                key={photo}
                type="button"
                onClick={() => setIndex(photoIndex)}
                aria-label={`Ver foto ${photoIndex + 1}`}
                aria-current={photoIndex === index}
                className={cn("shrink-0 overflow-hidden rounded-arcade-control border-2", photoIndex === index ? "border-arcade-violet" : "border-transparent opacity-70 hover:opacity-100")}
              >
                <QuintaPhoto src={photo} alt="" className="h-14 w-20" sizes="80px" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function DetailSheet({
  row,
  guests,
  usdRate,
  votes,
  voter,
  participants,
  isFavorite,
  isDiscarded,
  inCompare,
  onClose,
  onFavorite,
  onDiscard,
  onCompare,
  updateVotes,
}: {
  row: QuintaRow | null;
  guests: number;
  usdRate: number;
  votes: VotesState;
  voter: Participant | null;
  participants: readonly Participant[];
  isFavorite: boolean;
  isDiscarded: boolean;
  inCompare: boolean;
  onClose: () => void;
  onFavorite: () => void;
  onDiscard: () => void;
  onCompare: () => void;
  updateVotes: (change: (state: VotesState) => VotesState) => void;
}) {
  const [draft, setDraft] = useState("");

  return (
    <Dialog.Root open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="surface-light fixed inset-y-0 right-0 z-50 flex w-full max-w-3xl flex-col border-l-2 border-arcade-ink shadow-arcade-lg outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-right-12 data-[state=open]:duration-300">
          {row && (() => {
            const { quinta } = row;
            const comments = votes.comments.filter((comment) => comment.quintaId === quinta.id);
            const byId = new Map(participants.map((participant) => [participant.id, participant]));
            const km = distanceKm(quinta);
            const rent = row.total === null ? null : row.total - quinta.cleaningArs;
            const deposit = quinta.depositUsd === null ? null : quinta.depositUsd * usdRate;
            const submit = () => {
              if (!voter || !draft.trim()) return;
              updateVotes((state) => addComment(state, { quintaId: quinta.id, authorId: voter.id, text: draft, at: new Date().toISOString() }));
              setDraft("");
            };

            return (
              <>
                <div className="flex items-start justify-between gap-3 border-b-2 border-arcade-ink/10 px-5 py-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <AvailabilityBadge availability={quinta.availability} />
                      <span className="text-sm font-semibold text-arcade-muted">{quinta.source}</span>
                    </div>
                    <Dialog.Title className="mt-1 text-2xl leading-tight font-extrabold">{quinta.name}</Dialog.Title>
                    <Dialog.Description className="flex items-center gap-1 text-arcade-muted">
                      <MapPin className="size-4" aria-hidden />
                      {quinta.location}{km !== null && ` · ≈ ${km} km de CABA`}
                    </Dialog.Description>
                  </div>
                  <Dialog.Close className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-arcade-ink bg-white" aria-label="Cerrar">
                    <X className="size-5" aria-hidden />
                  </Dialog.Close>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-5">
                  <div className="flex flex-col gap-6">
                    <Gallery photos={quinta.photos} name={quinta.name} />

                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={onFavorite} aria-pressed={isFavorite} className={cn("arcade-press inline-flex h-11 items-center gap-2 rounded-arcade-control border-2 border-arcade-ink px-4 font-bold shadow-arcade-sm", isFavorite ? "bg-arcade-pink" : "bg-white")}>
                        <Heart className={cn("size-5", isFavorite && "fill-arcade-ink")} aria-hidden />
                        {isFavorite ? "Mi favorita" : "Votar"}
                      </button>
                      <button type="button" onClick={onCompare} aria-pressed={inCompare} className={cn("arcade-press inline-flex h-11 items-center gap-2 rounded-arcade-control border-2 border-arcade-ink px-4 font-bold shadow-arcade-sm", inCompare ? "bg-arcade-violet text-white" : "bg-white")}>
                        <GitCompareArrows className="size-5" aria-hidden />
                        {inCompare ? "En el comparador" : "Comparar"}
                      </button>
                      <button type="button" onClick={onDiscard} aria-pressed={isDiscarded} className={cn("arcade-press inline-flex h-11 items-center gap-2 rounded-arcade-control border-2 border-arcade-ink px-4 font-bold shadow-arcade-sm", isDiscarded ? "bg-arcade-ink text-arcade-cream" : "bg-white")}>
                        <Ban className="size-5" aria-hidden />
                        {isDiscarded ? "Descartada por mí" : "Descartar"}
                      </button>
                      <a href={quinta.url} target="_blank" rel="noreferrer" className="arcade-press inline-flex h-11 items-center gap-2 rounded-arcade-control border-2 border-arcade-ink bg-arcade-yellow px-4 font-bold shadow-arcade-sm">
                        Publicación original <ExternalLink className="size-4" aria-hidden />
                      </a>
                      {quinta.videoUrl && (
                        <a href={quinta.videoUrl} target="_blank" rel="noreferrer" className="arcade-press inline-flex h-11 items-center gap-2 rounded-arcade-control border-2 border-arcade-ink bg-white px-4 font-bold shadow-arcade-sm">
                          <PlayCircle className="size-5" aria-hidden /> Video
                        </a>
                      )}
                    </div>
                    {!voter && <p className="-mt-3 text-sm text-arcade-muted">Para votar, elegí quién sos en la sección de votación.</p>}

                    {quinta.description && (
                      <Section title="Descripción">
                        <p className="leading-relaxed">{quinta.description}</p>
                      </Section>
                    )}

                    <Section title="Precio desglosado">
                      <dl className="grid gap-2 sm:grid-cols-2">
                        <Fact label="Alquiler" value={rent === null ? null : `${formatArs(rent)} (${quinta.price?.currency === "USD" ? `USD ${quinta.price.amount}` : "en pesos"})`} />
                        <Fact label="Limpieza" value={quinta.price ? (quinta.cleaningArs ? formatArs(quinta.cleaningArs) : "Incluida en el total") : null} />
                        <Fact label="Total de la estadía" value={row.total === null ? null : formatArs(row.total)} />
                        <Fact label={`Por persona (${guests})`} value={row.perPerson === null ? null : formatArs(row.perPerson)} />
                        <Fact label="Por noche" value={row.perNight === null ? null : formatArs(row.perNight)} />
                        <Fact label="Depósito reembolsable" value={deposit === null ? null : `USD ${quinta.depositUsd} ≈ ${formatArs(deposit)}`} />
                      </dl>
                      <p className="text-sm text-arcade-muted">{quinta.priceNote}</p>
                      {exceedsCapacity(quinta, guests) && <p className="font-semibold text-red-700">Atención: la capacidad máxima es {quinta.capacityMax} y son {guests}.</p>}
                    </Section>

                    <Section title="Distribución">
                      <dl className="grid gap-2 sm:grid-cols-2">
                        <Fact label="Capacidad" value={quinta.capacityLabel} />
                        <Fact label="Dormitorios" value={quinta.bedrooms === null ? null : String(quinta.bedrooms)} />
                        <Fact label="Camas" value={quinta.bedsLabel} />
                        <Fact label="Baños" value={quinta.bathroomsLabel} />
                      </dl>
                    </Section>

                    <Section title="Características y servicios">
                      <div className="flex flex-wrap gap-1.5">
                        <Known value={quinta.amenities.pool} label={quinta.poolLabel} />
                        <Known value={quinta.amenities.grill} label="Parrilla" />
                        <Known value={quinta.amenities.quincho} label="Quincho" />
                        <Known value={quinta.amenities.airConditioning} label="Aire acondicionado" />
                        <Known value={quinta.amenities.wifi} label="WiFi" />
                        <Known value={quinta.amenities.pets} label="Mascotas" />
                      </div>
                      <p className="text-xs text-arcade-muted">Línea punteada con signo de pregunta = sin confirmar en la publicación.</p>
                    </Section>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Section title="Ventajas">
                        <ul className="flex flex-col gap-1.5">
                          {quinta.highlights.map((item) => <li key={item} className="flex gap-2"><ThumbsUp className="mt-0.5 size-4 shrink-0 text-teal-700" aria-hidden />{item}</li>)}
                        </ul>
                      </Section>
                      <Section title="Desventajas">
                        <ul className="flex flex-col gap-1.5">
                          {quinta.watchOuts.map((item) => <li key={item} className="flex gap-2"><ThumbsDown className="mt-0.5 size-4 shrink-0 text-red-700" aria-hidden />{item}</li>)}
                        </ul>
                      </Section>
                    </div>

                    <Section title="Reglas, reserva y cancelación">
                      <dl className="grid gap-2 sm:grid-cols-2">
                        <Fact label="Música, ruido y reuniones" value={quinta.rules.length ? quinta.rules.join(" · ") : null} />
                        <Fact label="Ingreso y salida" value={quinta.checkInOut} />
                        <Fact label="Seña" value={quinta.bookingShare === null ? null : quinta.bookingShare === 0 ? "$0 al reservar (se paga después)" : `${quinta.bookingShare * 100}% del alquiler`} />
                        <Fact label="Cancelación" value={quinta.cancellationLabel} />
                        <Fact label="Gastos adicionales" value={quinta.extras} />
                        <Fact label="Fechas" value={TRIP.dates} />
                      </dl>
                    </Section>

                    <Section title="Índice de conveniencia">
                      <div className="flex items-center gap-4">
                        <ScoreRing score={row.score.score} completeness={row.score.completeness} />
                        <div className="text-sm">
                          <p className="font-semibold">
                            {row.score.score === null ? "Sin datos suficientes" : `${row.score.score} de 100`}
                            {row.score.completeness < 1 && row.score.score !== null && ` · parcial (${Math.round(row.score.completeness * 100)}% de los datos)`}
                          </p>
                          <p className="text-arcade-muted">
                            {CRITERIA.map(({ key, label }) => `${label}: ${row.score.breakdown[key] === null ? "sin datos" : Math.round((row.score.breakdown[key] ?? 0) * 100)}`).join(" · ")}
                          </p>
                        </div>
                      </div>
                    </Section>

                    <Section title={`Votos (${row.voters.length})`}>
                      <div className="flex flex-wrap items-center gap-3">
                        <VoterStack voters={row.voters} max={8} />
                        {row.voters.length > 0 && <span className="text-sm">{row.voters.map((participant) => participant.name).join(", ")}</span>}
                      </div>
                    </Section>

                    <Section title={`Comentarios (${comments.length})`}>
                      {comments.length === 0 && <p className="text-arcade-muted">Todavía nadie comentó esta quinta.</p>}
                      <ul className="flex flex-col gap-2">
                        {comments.map((comment) => {
                          const author = byId.get(comment.authorId);
                          return (
                            <li key={comment.id} className="flex gap-3 rounded-arcade-control border-2 border-arcade-ink/10 bg-white/70 p-3">
                              {author ? <ParticipantDot participant={author} /> : <span className="size-8 shrink-0 rounded-full bg-arcade-ink/20" />}
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold">{author?.name ?? "Alguien que ya no está"}</p>
                                <p className="break-words">{comment.text}</p>
                              </div>
                              {voter?.id === comment.authorId && (
                                <button type="button" onClick={() => updateVotes((state) => removeComment(state, comment.id))} aria-label="Borrar mi comentario" className="flex size-9 shrink-0 items-center justify-center rounded-full text-arcade-muted hover:bg-arcade-pink/30">
                                  <Trash2 className="size-4" aria-hidden />
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                      {voter ? (
                        <form
                          className="flex gap-2"
                          onSubmit={(event) => {
                            event.preventDefault();
                            submit();
                          }}
                        >
                          <label className="sr-only" htmlFor={`comment-${quinta.id}`}>Comentario de {voter.name}</label>
                          <input
                            id={`comment-${quinta.id}`}
                            value={draft}
                            maxLength={MAX_COMMENT_LENGTH}
                            onChange={(event) => setDraft(event.target.value)}
                            placeholder={`Comentá como ${voter.name}…`}
                            className="h-11 min-w-0 flex-1 rounded-arcade-control border-2 border-arcade-ink bg-white px-3 focus-visible:border-arcade-violet focus-visible:outline-none"
                          />
                          <button type="submit" disabled={!draft.trim()} aria-label="Enviar comentario" className="flex size-11 items-center justify-center rounded-arcade-control border-2 border-arcade-ink bg-arcade-yellow disabled:opacity-50">
                            <Send className="size-5" aria-hidden />
                          </button>
                        </form>
                      ) : (
                        <p className="text-sm text-arcade-muted">Elegí quién sos en la sección de votación para comentar.</p>
                      )}
                    </Section>

                    <p className="flex items-center gap-1.5 text-xs text-arcade-muted">
                      <CalendarCheck className="size-4" aria-hidden />
                      Verificado el {DATE.format(new Date(TRIP.updatedAt))} desde la publicación original. <Rating rating={quinta.rating} className="ml-1" />
                    </p>
                  </div>
                </div>
              </>
            );
          })()}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
