"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ExternalLink, ThumbsDown, ThumbsUp } from "lucide-react";
import { Fragment, useState } from "react";

import { CRITERIA } from "@/lib/quintas/score";
import { formatArs } from "@/lib/quintas/pricing";
import { cn } from "@/lib/utils";

import { AvailabilityBadge, Known, QuintaPhoto, Rating, ScoreRing, Tip, VoterStack } from "./primitives";
import type { QuintaRow } from "./use-quintas";

type Column = {
  key: string;
  label: string;
  help?: string;
  value: (row: QuintaRow) => number | null;
  /** Which end is best, for highlighting. */
  best?: "min" | "max";
};

const COLUMNS: Column[] = [
  { key: "perPerson", label: "Por persona", help: "Total de la estadía dividido por la cantidad de personas.", value: (row) => row.perPerson, best: "min" },
  { key: "total", label: "Total", help: "Alquiler más limpieza cobrada aparte, en pesos.", value: (row) => row.total, best: "min" },
  { key: "bedrooms", label: "Dorm.", value: (row) => row.quinta.bedrooms, best: "max" },
  { key: "beds", label: "Camas", value: (row) => row.quinta.beds, best: "max" },
  { key: "bathrooms", label: "Baños", value: (row) => row.quinta.bathrooms, best: "max" },
  { key: "rating", label: "Calificación", value: (row) => row.quinta.rating?.value ?? null, best: "max" },
  { key: "score", label: "Índice", help: "Índice de conveniencia de 0 a 100. El asterisco marca un índice parcial.", value: (row) => row.score.score, best: "max" },
  { key: "votes", label: "Votos", value: (row) => row.voters.length, best: "max" },
];

function bestValues(rows: readonly QuintaRow[]): Map<string, number> {
  const best = new Map<string, number>();
  for (const column of COLUMNS) {
    const values = rows
      .filter((row) => row.quinta.availability !== "unavailable")
      .map(column.value)
      .filter((value): value is number => value !== null && value > 0);
    if (values.length > 1) best.set(column.key, column.best === "min" ? Math.min(...values) : Math.max(...values));
  }
  return best;
}

function cellText(column: Column, row: QuintaRow): string {
  switch (column.key) {
    case "perPerson":
      return formatArs(row.perPerson);
    case "total":
      return formatArs(row.total);
    case "bedrooms":
      return row.quinta.bedrooms?.toString() ?? "—";
    case "beds":
      return row.quinta.bedsLabel;
    case "bathrooms":
      return row.quinta.bathroomsLabel;
    default:
      return "";
  }
}

export function QuintasTable({ rows, onDetails }: { rows: readonly QuintaRow[]; onDetails: (id: string) => void }) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const best = bestValues(rows);

  const sorted = sort
    ? [...rows].sort((a, b) => {
        const column = COLUMNS.find((item) => item.key === sort.key);
        const va = column?.value(a) ?? null;
        const vb = column?.value(b) ?? null;
        if (va === null) return vb === null ? 0 : 1;
        if (vb === null) return -1;
        return (va - vb) * sort.dir;
      })
    : rows;

  const toggleSort = (key: string) =>
    setSort((current) => (current?.key === key ? (current.dir === 1 ? { key, dir: -1 } : null) : { key, dir: 1 }));

  return (
    <div className="surface-light arcade-edge overflow-hidden rounded-arcade-card shadow-arcade">
      <div className="relative max-h-[75vh] overflow-auto">
        <table className="w-full min-w-[60rem] border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-left text-xs font-bold tracking-wide text-arcade-muted uppercase">
              <th scope="col" className="sticky top-0 left-0 z-20 border-b-2 border-arcade-ink bg-arcade-cream px-3 py-3">Quinta</th>
              <th scope="col" className="sticky top-0 z-10 border-b-2 border-arcade-ink bg-arcade-cream px-3 py-3">Estado</th>
              {COLUMNS.map((column) => {
                const active = sort?.key === column.key;
                const Icon = !active ? ArrowUpDown : sort.dir === 1 ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
                    className="sticky top-0 z-10 border-b-2 border-arcade-ink bg-arcade-cream px-3 py-3 whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-0.5">
                      <button type="button" onClick={() => toggleSort(column.key)} className="inline-flex items-center gap-1 rounded px-1 py-1 uppercase hover:bg-arcade-yellow/40">
                        {column.label}
                        <Icon className={cn("size-3.5", !active && "opacity-40")} aria-hidden />
                      </button>
                      {column.help && <Tip text={column.help} />}
                    </span>
                  </th>
                );
              })}
              <th scope="col" className="sticky top-0 z-10 border-b-2 border-arcade-ink bg-arcade-cream px-3 py-3"><span className="sr-only">Más</span></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => {
              const { quinta } = row;
              const expanded = open === quinta.id;
              const muted = quinta.availability === "unavailable";
              return (
                <Fragment key={quinta.id}>
                  <tr className={cn("group/row transition-colors hover:bg-arcade-yellow/15", muted && "text-arcade-muted")}>
                    <th scope="row" className="sticky left-0 z-[5] border-b border-arcade-ink/10 bg-arcade-raised px-3 py-2.5 text-left font-normal group-hover/row:bg-[#fff6d6]">
                      <button type="button" onClick={() => onDetails(quinta.id)} className="flex items-center gap-3 text-left">
                        <QuintaPhoto src={quinta.photos[0]} alt="" className="size-12 shrink-0 rounded-arcade-control border-2 border-arcade-ink" sizes="48px" />
                        <span className="min-w-0">
                          <span className="block max-w-56 truncate font-bold text-arcade-text hover:underline">{quinta.name}</span>
                          <span className="block max-w-56 truncate text-xs text-arcade-muted">{quinta.location}</span>
                        </span>
                      </button>
                    </th>
                    <td className="border-b border-arcade-ink/10 px-3 py-2.5"><AvailabilityBadge availability={quinta.availability} /></td>
                    {COLUMNS.map((column) => {
                      const value = column.value(row);
                      const isBest = !muted && value !== null && best.get(column.key) === value;
                      return (
                        <td key={column.key} className="border-b border-arcade-ink/10 px-3 py-2.5 whitespace-nowrap" data-tabular>
                          <span className={cn("inline-flex items-center rounded px-1.5 py-0.5", isBest && "bg-arcade-turquoise/35 font-bold")}>
                            {column.key === "rating" ? (
                              <Rating rating={quinta.rating} />
                            ) : column.key === "score" ? (
                              <ScoreRing score={row.score.score} completeness={row.score.completeness} size="sm" />
                            ) : column.key === "votes" ? (
                              <VoterStack voters={row.voters} max={3} />
                            ) : (
                              cellText(column, row)
                            )}
                          </span>
                          {isBest && <span className="sr-only"> (mejor valor)</span>}
                        </td>
                      );
                    })}
                    <td className="border-b border-arcade-ink/10 px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => setOpen(expanded ? null : quinta.id)}
                        aria-expanded={expanded}
                        aria-controls={`row-${quinta.id}`}
                        aria-label={expanded ? "Ocultar más información" : "Ver más información"}
                        className="flex size-9 items-center justify-center rounded-full border-2 border-arcade-ink bg-white"
                      >
                        <ChevronDown className={cn("size-4 transition-transform duration-200", expanded && "rotate-180")} aria-hidden />
                      </button>
                    </td>
                  </tr>
                  {expanded && (
                    <tr id={`row-${quinta.id}`}>
                      <td colSpan={COLUMNS.length + 3} className="border-b-2 border-arcade-ink/20 bg-arcade-cream/60 px-4 py-4">
                        <div className="sticky left-4 grid max-w-[calc(100vw-4rem)] gap-4 sm:max-w-5xl md:grid-cols-3">
                          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                            <dt className="font-semibold text-arcade-muted">Precio</dt><dd>{quinta.priceNote}</dd>
                            <dt className="font-semibold text-arcade-muted">Capacidad</dt><dd>{quinta.capacityLabel}</dd>
                            <dt className="font-semibold text-arcade-muted">Pileta</dt><dd>{quinta.poolLabel}</dd>
                            <dt className="font-semibold text-arcade-muted">Cancelación</dt><dd>{quinta.cancellationLabel}</dd>
                            <dt className="font-semibold text-arcade-muted">Fuente</dt>
                            <dd><a href={quinta.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold underline">{quinta.source} <ExternalLink className="size-3.5" aria-hidden /></a></dd>
                          </dl>
                          <ul className="flex flex-col gap-1">
                            {quinta.highlights.map((item) => (
                              <li key={item} className="flex gap-2"><ThumbsUp className="mt-0.5 size-4 shrink-0 text-teal-700" aria-hidden />{item}</li>
                            ))}
                            {quinta.watchOuts.map((item) => (
                              <li key={item} className="flex gap-2"><ThumbsDown className="mt-0.5 size-4 shrink-0 text-red-700" aria-hidden />{item}</li>
                            ))}
                          </ul>
                          <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              <Known value={quinta.amenities.pool} label="Pileta" />
                              <Known value={quinta.amenities.grill} label="Parrilla" />
                              <Known value={quinta.amenities.quincho} label="Quincho" />
                              <Known value={quinta.amenities.airConditioning} label="Aire" />
                              <Known value={quinta.amenities.wifi} label="WiFi" />
                            </div>
                            <p className="text-xs text-arcade-muted">
                              Índice: {CRITERIA.map(({ key, label }) => {
                                const value = row.score.breakdown[key];
                                return `${label} ${value === null ? "s/d" : Math.round(value * 100)}`;
                              }).join(" · ")}
                            </p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t-2 border-arcade-ink/10 px-4 py-2 text-xs text-arcade-muted">
        <span className="rounded bg-arcade-turquoise/35 px-1.5 font-bold">Resaltado</span> = mejor valor entre las disponibles. Tocá un encabezado para ordenar.
      </p>
    </div>
  );
}
