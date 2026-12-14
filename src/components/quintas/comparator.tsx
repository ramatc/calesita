"use client";

import { GitCompareArrows, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { TRIP } from "@/content/quintas";
import { distanceKm, exceedsCapacity, formatArs } from "@/lib/quintas/pricing";
import { cn } from "@/lib/utils";

import { Known, QuintaPhoto, Rating, ScoreRing, VoterStack } from "./primitives";
import type { QuintaRow } from "./use-quintas";

type Line = { label: string; key: (row: QuintaRow) => string; render?: (row: QuintaRow) => ReactNode };

const yesNo = (value: boolean | null) => (value === null ? "?" : value ? "sí" : "no");

const LINES: Line[] = [
  { label: "Precio por persona", key: (row) => formatArs(row.perPerson) },
  { label: "Precio total", key: (row) => formatArs(row.total) },
  { label: "Precio por noche", key: (row) => formatArs(row.perNight) },
  { label: "Ubicación", key: (row) => `${row.quinta.location} · ${distanceKm(row.quinta) ?? "?"} km` , render: (row) => <>{row.quinta.location}<span className="block text-xs text-arcade-muted">{distanceKm(row.quinta) === null ? "Distancia sin confirmar" : `≈ ${distanceKm(row.quinta)} km del Obelisco`}</span></> },
  { label: "Capacidad", key: (row) => row.quinta.capacityLabel },
  { label: "Camas", key: (row) => row.quinta.bedsLabel },
  { label: "Dormitorios", key: (row) => String(row.quinta.bedrooms ?? "Sin confirmar") },
  { label: "Baños", key: (row) => row.quinta.bathroomsLabel },
  { label: "Pileta", key: (row) => row.quinta.poolLabel },
  {
    label: "Servicios",
    key: (row) => Object.values(row.quinta.amenities).map(yesNo).join(),
    render: (row) => (
      <span className="flex flex-wrap gap-1">
        <Known value={row.quinta.amenities.grill} label="Parrilla" />
        <Known value={row.quinta.amenities.quincho} label="Quincho" />
        <Known value={row.quinta.amenities.airConditioning} label="Aire" />
        <Known value={row.quinta.amenities.wifi} label="WiFi" />
        <Known value={row.quinta.amenities.pets} label="Mascotas" />
      </span>
    ),
  },
  { label: "Calificación", key: (row) => String(row.quinta.rating?.value ?? "-"), render: (row) => <Rating rating={row.quinta.rating} /> },
  { label: "Reseñas", key: (row) => String(row.quinta.rating?.count ?? "Sin reseñas") },
  { label: "Cancelación", key: (row) => row.quinta.cancellationLabel },
  { label: "Ingreso y salida", key: (row) => row.quinta.checkInOut ?? "Sin confirmar" },
  { label: "Seña", key: (row) => (row.quinta.bookingShare === null ? "Sin confirmar" : row.quinta.bookingShare === 0 ? "$0 al reservar" : `${row.quinta.bookingShare * 100}% del alquiler`) },
  { label: "Depósito en garantía", key: (row) => (row.quinta.depositUsd === null ? "Sin confirmar" : `USD ${row.quinta.depositUsd} (reembolsable)`) },
  { label: "Gastos adicionales", key: (row) => row.quinta.extras ?? "Sin confirmar" },
  { label: "Ventajas", key: (row) => row.quinta.highlights.join(), render: (row) => <List items={row.quinta.highlights} /> },
  { label: "Desventajas", key: (row) => row.quinta.watchOuts.join(), render: (row) => <List items={row.quinta.watchOuts} tone="text-red-800" /> },
  { label: "Restricciones", key: (row) => row.quinta.rules.join() || "Sin confirmar", render: (row) => (row.quinta.rules.length ? <List items={row.quinta.rules} /> : "Sin confirmar") },
  { label: "Votos del grupo", key: (row) => row.voters.map((voter) => voter.id).join(), render: (row) => <VoterStack voters={row.voters} /> },
  { label: "Índice", key: (row) => String(row.score.score), render: (row) => <ScoreRing score={row.score.score} completeness={row.score.completeness} size="sm" /> },
];

function List({ items, tone }: { items: readonly string[]; tone?: string }) {
  return <ul className={cn("flex list-disc flex-col gap-0.5 pl-4", tone)}>{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}

export function PriceChart({ rows }: { rows: readonly QuintaRow[] }) {
  const priced = rows.filter((row) => row.perPerson !== null);
  const max = Math.max(1, ...priced.map((row) => row.perPerson ?? 0));
  if (priced.length === 0) return null;

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-bold">Precio por persona</figcaption>
      <ul className="flex flex-col gap-2">
        {[...priced].sort((a, b) => (a.perPerson ?? 0) - (b.perPerson ?? 0)).map((row) => (
          <li key={row.quinta.id} className="grid grid-cols-[minmax(6rem,10rem)_1fr] items-center gap-3 text-sm">
            <span className="truncate font-semibold">{row.quinta.name}</span>
            <span className="flex items-center gap-2">
              <span
                className="h-6 rounded-r-full border-2 border-arcade-ink bg-arcade-yellow transition-[width] duration-500 ease-out"
                style={{ width: `${Math.max(4, ((row.perPerson ?? 0) / max) * 100)}%` }}
                aria-hidden
              />
              <span className="shrink-0 font-bold" data-tabular>{formatArs(row.perPerson)}</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export function Comparator({
  rows,
  guests,
  onRemove,
  onDetails,
}: {
  rows: readonly QuintaRow[];
  guests: number;
  onRemove: (id: string) => void;
  onDetails: (id: string) => void;
}) {
  const [onlyDiff, setOnlyDiff] = useState(false);

  if (rows.length < 2) {
    return (
      <div className="surface-light arcade-edge flex flex-col items-center gap-3 rounded-arcade-card px-6 py-12 text-center shadow-arcade">
        <GitCompareArrows className="size-10 text-arcade-violet" aria-hidden />
        <p className="text-lg font-bold">Elegí entre 2 y 4 quintas para compararlas</p>
        <p className="max-w-md text-arcade-muted">
          Tocá el botón de comparar en las tarjetas o en la ficha de cada quinta. {rows.length === 1 && "Ya tenés una elegida."}
        </p>
      </div>
    );
  }

  const lines = onlyDiff ? LINES.filter((line) => new Set(rows.map(line.key)).size > 1) : LINES;

  return (
    <div className="surface-light arcade-edge flex flex-col gap-5 rounded-arcade-card p-4 shadow-arcade sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-bold">Comparando {rows.length} quintas · {TRIP.nights} noches · {guests} personas</p>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
          <input type="checkbox" checked={onlyDiff} onChange={(event) => setOnlyDiff(event.target.checked)} className="size-5 accent-arcade-violet" />
          Mostrar solo diferencias
        </label>
      </div>
      <PriceChart rows={rows} />
      <div className="relative -mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
        <table className="w-full min-w-[36rem] border-separate border-spacing-0 text-sm" style={{ tableLayout: "fixed" }}>
          <colgroup>
            <col className="w-32 sm:w-40" />
            {rows.map((row) => <col key={row.quinta.id} />)}
          </colgroup>
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">Dato</span></th>
              {rows.map((row) => (
                <th key={row.quinta.id} scope="col" className="px-2 pb-3 text-left align-top font-normal">
                  <div className="relative">
                    <QuintaPhoto src={row.quinta.photos[0]} alt="" className="aspect-[4/3] w-full rounded-arcade-control border-2 border-arcade-ink" sizes="25vw" />
                    <button
                      type="button"
                      onClick={() => onRemove(row.quinta.id)}
                      aria-label={`Sacar ${row.quinta.name} del comparador`}
                      className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full border-2 border-arcade-ink bg-white"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                  <button type="button" onClick={() => onDetails(row.quinta.id)} className="mt-2 block text-left font-bold hover:underline">
                    {row.quinta.name}
                  </button>
                  {exceedsCapacity(row.quinta, guests) && <span className="text-xs font-bold text-red-700">No entran {guests}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => {
              const differs = new Set(rows.map(line.key)).size > 1;
              return (
                <tr key={line.label} className={cn(differs && "bg-arcade-yellow/15")}>
                  <th scope="row" className="border-t border-arcade-ink/10 py-2.5 pr-2 text-left align-top text-xs font-bold text-arcade-muted uppercase">
                    {line.label}
                    {differs && <span className="ml-1 inline-block size-1.5 rounded-full bg-arcade-orange align-middle" aria-label="difiere" />}
                  </th>
                  {rows.map((row) => (
                    <td key={row.quinta.id} className="border-t border-arcade-ink/10 px-2 py-2.5 align-top break-words">
                      {line.render ? line.render(row) : line.key(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
            {lines.length === 0 && (
              <tr><td colSpan={rows.length + 1} className="py-6 text-center text-arcade-muted">No hay diferencias entre estas quintas.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
