"use client";

import { BedDouble, Bath, DoorOpen, ExternalLink, GitCompareArrows, Heart, MapPin, Users } from "lucide-react";
import type { ReactNode } from "react";

import { exceedsCapacity, formatArs } from "@/lib/quintas/pricing";
import { cn } from "@/lib/utils";

import { AvailabilityBadge, Known, QuintaPhoto, Rating, ScoreRing, VoterStack } from "./primitives";
import type { QuintaRow } from "./use-quintas";

export type CardActions = {
  isFavorite: boolean;
  isDiscarded: boolean;
  inCompare: boolean;
  guests: number;
  onFavorite: () => void;
  onCompare: () => void;
  onDetails: () => void;
};

function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 [&_svg]:size-4 [&_svg]:text-arcade-violet">
      {icon}
      {children}
    </span>
  );
}

export function QuintaCard({
  row,
  actions,
  badge,
  priority = false,
}: {
  row: QuintaRow;
  actions: CardActions;
  badge?: string;
  priority?: boolean;
}) {
  const { quinta, perPerson, total, score, voters } = row;
  const overCapacity = exceedsCapacity(quinta, actions.guests);

  return (
    <article
      className={cn(
        "group/card surface-light arcade-edge flex flex-col overflow-hidden rounded-arcade-card shadow-arcade transition-[translate,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-arcade-lg",
        (quinta.availability === "unavailable" || actions.isDiscarded) && "opacity-75",
      )}
    >
      <div className="relative">
        <button type="button" onClick={actions.onDetails} className="block w-full" aria-label={`Ver detalles de ${quinta.name}`}>
          <QuintaPhoto src={quinta.photos[0]} alt="" className="aspect-[4/3] w-full" priority={priority} />
        </button>
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <AvailabilityBadge availability={quinta.availability} />
          <button
            type="button"
            onClick={actions.onFavorite}
            aria-pressed={actions.isFavorite}
            aria-label={actions.isFavorite ? `Quitar mi voto a ${quinta.name}` : `Votar ${quinta.name} como favorita`}
            className="pointer-events-auto flex size-11 items-center justify-center rounded-full border-2 border-arcade-ink bg-white text-arcade-ink shadow-arcade-sm transition-transform duration-150 hover:scale-110 active:scale-95"
          >
            <Heart className={cn("size-5 transition-colors", actions.isFavorite && "fill-arcade-pink text-arcade-ink")} aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        {badge && (
          <div className="-mt-7 flex flex-wrap gap-1.5">
            {badge.split(" · ").map((label) => (
              <span key={label} className="relative rounded-full border-2 border-arcade-ink bg-arcade-yellow px-2.5 py-0.5 text-xs font-bold text-arcade-ink shadow-arcade-sm">
                {label}
              </span>
            ))}
          </div>
        )}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg leading-tight font-bold">{quinta.name}</h3>
            <p className="mt-0.5 flex items-center gap-1 text-sm text-arcade-muted">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{quinta.location} · {quinta.source}</span>
            </p>
          </div>
          <ScoreRing score={score.score} completeness={score.completeness} size="sm" />
        </div>

        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-2xl font-extrabold" data-tabular>
              {perPerson === null ? "Sin confirmar" : formatArs(perPerson)}
              {perPerson !== null && <span className="text-sm font-semibold text-arcade-muted"> / persona</span>}
            </p>
            <p className="text-sm text-arcade-muted" data-tabular>
              {total === null ? quinta.priceNote : `${formatArs(total)} en total`}
            </p>
          </div>
          <Rating rating={quinta.rating} className="text-sm" />
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
          <Fact icon={<DoorOpen />}>{quinta.bedrooms ?? "?"} dorm.</Fact>
          <Fact icon={<BedDouble />}>{quinta.beds ?? "?"} camas</Fact>
          <Fact icon={<Bath />}>{quinta.bathrooms?.toLocaleString("es-AR") ?? "?"} {quinta.bathrooms === 1 ? "baño" : "baños"}</Fact>
          <Fact icon={<Users />}>
            <span className={cn(overCapacity && "font-bold text-red-700")}>hasta {quinta.capacityMax ?? "?"}</span>
          </Fact>
        </div>
        {overCapacity && <p className="text-xs font-semibold text-red-700">No entran {actions.guests} personas.</p>}

        <div className="flex flex-wrap gap-1.5">
          <Known value={quinta.amenities.pool} label="Pileta" />
          <Known value={quinta.amenities.grill} label="Parrilla" />
          <Known value={quinta.amenities.airConditioning} label="Aire" />
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t-2 border-arcade-ink/10 pt-3">
          <VoterStack voters={voters} />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={actions.onCompare}
              aria-pressed={actions.inCompare}
              aria-label={actions.inCompare ? `Sacar ${quinta.name} del comparador` : `Agregar ${quinta.name} al comparador`}
              title="Comparar"
              className={cn(
                "flex size-11 items-center justify-center rounded-arcade-control border-2 border-arcade-ink transition-colors",
                actions.inCompare ? "bg-arcade-violet text-white" : "bg-white hover:bg-arcade-cream",
              )}
            >
              <GitCompareArrows className="size-5" aria-hidden />
            </button>
            <a
              href={quinta.url}
              target="_blank"
              rel="noreferrer"
              aria-label={`Abrir la publicación original de ${quinta.name}`}
              title="Publicación original"
              className="flex size-11 items-center justify-center rounded-arcade-control border-2 border-arcade-ink bg-white transition-colors hover:bg-arcade-cream"
            >
              <ExternalLink className="size-5" aria-hidden />
            </a>
            <button
              type="button"
              onClick={actions.onDetails}
              className="arcade-press h-11 rounded-arcade-control border-2 border-arcade-ink bg-arcade-yellow px-3.5 font-bold text-arcade-ink shadow-arcade-sm"
            >
              Detalles
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
