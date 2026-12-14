"use client";

import { Check, CircleHelp, HelpCircle, ImageOff, Star, X } from "lucide-react";
import Image from "next/image";
import { useState, type ReactNode } from "react";

import { CharacterAvatar } from "@/components/characters/character-avatar";
import type { Availability } from "@/content/quintas";
import type { Participant } from "@/lib/participants";
import { cn } from "@/lib/utils";

export const AVAILABILITY: Record<Availability, { label: string; className: string }> = {
  available: { label: "Disponible", className: "bg-arcade-turquoise text-arcade-ink" },
  unavailable: { label: "Ocupada", className: "bg-arcade-pink text-arcade-ink" },
  unknown: { label: "Sin confirmar", className: "bg-arcade-cream text-arcade-ink" },
};

export function AvailabilityBadge({ availability, className }: { availability: Availability; className?: string }) {
  const { label, className: tone } = AVAILABILITY[availability];
  return (
    <span className={cn("inline-flex items-center rounded-full border-2 border-arcade-ink px-2.5 py-0.5 text-xs font-bold", tone, className)}>
      {label}
    </span>
  );
}

/** Real listing photo; missing or broken photos show a neutral placeholder, never a stock image. */
export function QuintaPhoto({
  src,
  alt,
  className,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority = false,
}: {
  src: string | undefined;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const broken = !src || failed === src;

  return (
    <div className={cn("relative overflow-hidden bg-arcade-raised", className)}>
      {broken ? (
        <div className="flex size-full flex-col items-center justify-center gap-1 text-arcade-muted">
          <ImageOff className="size-7" aria-hidden />
          <span className="text-xs font-semibold">Sin foto confirmada</span>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          sizes={sizes}
          priority={priority}
          loading={priority ? undefined : "lazy"}
          className="object-cover transition-transform duration-500 ease-out group-hover/card:scale-[1.04]"
          onError={() => setFailed(src)}
        />
      )}
    </div>
  );
}

export function Rating({ rating, className }: { rating: { value: number; count: number } | null; className?: string }) {
  if (!rating) return <span className={cn("text-arcade-muted", className)}>Sin reseñas</span>;
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <Star className="size-4 fill-arcade-yellow text-arcade-ink" aria-hidden />
      <span className="font-bold" data-tabular>{rating.value.toLocaleString("es-AR", { minimumFractionDigits: 1 })}</span>
      <span className="text-arcade-muted">({rating.count})</span>
    </span>
  );
}

/** Yes / no / unknown, so "not listed" never reads as "no". */
export function Known({ value, label }: { value: boolean | null; label: string }) {
  const Icon = value === null ? HelpCircle : value ? Check : X;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border-2 px-2 py-0.5 text-xs font-semibold",
        value === true && "border-arcade-ink bg-arcade-turquoise/40",
        value === false && "border-arcade-ink/40 text-arcade-muted line-through",
        value === null && "border-dashed border-arcade-ink/40 text-arcade-muted",
      )}
      title={value === null ? "Sin confirmar" : undefined}
    >
      <Icon className="size-3.5" aria-hidden />
      {label}
      {value === null && <span className="sr-only">: sin confirmar</span>}
    </span>
  );
}

export function Tip({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <span className="group/tip relative inline-flex items-center gap-1">
      {children}
      <button type="button" className="inline-flex size-5 items-center justify-center rounded-full text-arcade-muted hover:text-arcade-text focus-visible:outline-2" aria-label={text}>
        <CircleHelp className="size-3.5" aria-hidden />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute top-full left-1/2 z-30 mt-1 w-56 -translate-x-1/2 rounded-arcade-control border-2 border-arcade-ink bg-arcade-ink px-2.5 py-1.5 text-xs font-medium normal-case tracking-normal text-arcade-cream opacity-0 shadow-arcade-sm transition-opacity duration-150 group-focus-within/tip:opacity-100 group-hover/tip:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}

export function ParticipantDot({ participant, size = "xs" }: { participant: Participant; size?: "xs" | "sm" }) {
  if (participant.kind === "character") return <CharacterAvatar character={participant.character} size={size} />;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-arcade-yellow font-bold text-arcade-ink ring-2 ring-arcade-ink",
        size === "xs" ? "size-8 text-sm" : "size-11 text-lg",
      )}
    >
      {participant.name.charAt(0).toUpperCase()}
    </span>
  );
}

export function VoterStack({ voters, max = 4 }: { voters: readonly Participant[]; max?: number }) {
  if (voters.length === 0) return <span className="text-sm text-arcade-muted">Sin votos</span>;
  const shown = voters.slice(0, max);
  return (
    <span role="img" aria-label={`Votos: ${voters.map((voter) => voter.name).join(", ")}`} className="inline-flex items-center -space-x-2">
      {shown.map((voter) => <ParticipantDot key={voter.id} participant={voter} />)}
      {voters.length > max && (
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-arcade-ink text-xs font-bold text-arcade-cream ring-2 ring-arcade-ink">
          +{voters.length - max}
        </span>
      )}
    </span>
  );
}

export function ScoreRing({ score, completeness, size = "md" }: { score: number | null; completeness: number; size?: "sm" | "md" }) {
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const filled = score === null ? 0 : (score / 100) * circumference;
  const box = size === "sm" ? "size-11" : "size-14";
  const label =
    score === null
      ? "Índice sin datos"
      : `Índice ${score} de 100${completeness < 1 ? `, parcial: ${Math.round(completeness * 100)}% de los datos` : ""}`;

  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center", box)} role="img" aria-label={label} title={label}>
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
        <circle cx="20" cy="20" r={radius} fill="var(--arcade-cream)" stroke="var(--arcade-ink)" strokeWidth="2" />
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          stroke="var(--arcade-violet)"
          strokeWidth="5"
          strokeDasharray={`${filled} ${circumference}`}
          strokeOpacity={completeness < 1 ? 0.6 : 1}
          className="transition-[stroke-dasharray] duration-500"
        />
      </svg>
      <span className={cn("relative font-bold text-arcade-ink", size === "sm" ? "text-sm" : "text-base")} data-tabular>
        {score ?? "?"}
        {score !== null && completeness < 1 && <span aria-hidden>*</span>}
      </span>
    </span>
  );
}
