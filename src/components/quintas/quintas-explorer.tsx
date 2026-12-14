"use client";

import { GitCompareArrows, LayoutGrid, Map as MapIcon, Search, SearchX, SlidersHorizontal, Table2, X } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { QUINTAS } from "@/content/quintas";
import {
  countActiveFilters,
  EMPTY_FILTERS,
  locationOptions,
  matchesFilters,
  SORTS,
  type AmenityFilter,
  type Filters,
  type SortKey,
} from "@/lib/quintas/filters";
import { toggleCompare } from "@/lib/quintas/settings";
import { ranking, toggleDiscard, toggleFavorite } from "@/lib/quintas/votes";
import { cn } from "@/lib/utils";

import { BudgetCalculator } from "./budget-calculator";
import { Comparator } from "./comparator";
import { DetailSheet } from "./detail-sheet";
import { GroupVotes } from "./group-votes";
import { QuintaCard, type CardActions } from "./quinta-card";
import { QuintasMap } from "./quintas-map";
import { QuintasTable } from "./quintas-table";
import { ScoreWeights } from "./score-weights";
import { TripHeader } from "./trip-header";
import { useQuintas, type QuintaRow } from "./use-quintas";

const VIEWS = [
  { key: "cards", label: "Tarjetas", icon: LayoutGrid },
  { key: "table", label: "Tabla", icon: Table2 },
  { key: "compare", label: "Comparar", icon: GitCompareArrows },
  { key: "map", label: "Mapa", icon: MapIcon },
] as const;

type View = (typeof VIEWS)[number]["key"];

const AMENITY_FILTERS: { key: AmenityFilter; label: string }[] = [
  { key: "pool", label: "Pileta" },
  { key: "grill", label: "Parrilla" },
  { key: "quincho", label: "Quincho" },
  { key: "airConditioning", label: "Aire" },
];

function sortRows(rows: QuintaRow[], key: SortKey): QuintaRow[] {
  const value = (row: QuintaRow): number | null => {
    switch (key) {
      case "price":
        return row.perPerson === null ? null : -row.perPerson;
      case "rating":
        return row.quinta.rating?.value ?? null;
      case "beds":
        return row.quinta.beds;
      case "votes":
        return row.voters.length;
      default:
        return row.score.score;
    }
  };
  const rank = { available: 0, unknown: 1, unavailable: 2 } as const;
  return [...rows].sort((a, b) => {
    const byAvailability = rank[a.quinta.availability] - rank[b.quinta.availability];
    if (byAvailability) return byAvailability;
    const va = value(a);
    const vb = value(b);
    if (va === null) return vb === null ? 0 : 1;
    if (vb === null) return -1;
    return vb - va;
  });
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-11 rounded-full border-2 border-arcade-ink px-3.5 text-sm font-semibold transition-colors",
        active ? "bg-arcade-ink text-arcade-cream" : "bg-white hover:bg-arcade-cream",
      )}
    >
      {children}
    </button>
  );
}

function NumberSelect({ label, value, options, onChange, format }: { label: string; value: number; options: number[]; onChange: (value: number) => void; format?: (value: number) => string }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold">
      {label}
      <select value={value} onChange={(event) => onChange(Number(event.target.value))} className="h-11 rounded-arcade-control border-2 border-arcade-ink bg-white px-2.5 text-base">
        <option value={0}>Cualquiera</option>
        {options.map((option) => <option key={option} value={option}>{format ? format(option) : `${option} o más`}</option>)}
      </select>
    </label>
  );
}

function FiltersPanel({ filters, setFilters }: { filters: Filters; setFilters: (filters: Filters) => void }) {
  const patch = (change: Partial<Filters>) => setFilters({ ...filters, ...change });
  const towns = useMemo(() => locationOptions(QUINTAS), []);

  return (
    <div className="grid gap-4 border-t-2 border-arcade-ink/10 pt-4 sm:grid-cols-2 lg:grid-cols-4">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Presupuesto máximo por persona
        <span className="flex h-11 items-center rounded-arcade-control border-2 border-arcade-ink bg-white px-2.5">
          <span className="text-arcade-muted" aria-hidden>$</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            step={10000}
            value={filters.maxPerPerson ?? ""}
            placeholder="Sin tope"
            onChange={(event) => patch({ maxPerPerson: event.target.value ? Number(event.target.value) : null })}
            className="w-full bg-transparent px-1.5 text-base outline-none"
          />
        </span>
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Disponibilidad
        <select value={filters.availability} onChange={(event) => patch({ availability: event.target.value as Filters["availability"] })} className="h-11 rounded-arcade-control border-2 border-arcade-ink bg-white px-2.5 text-base">
          <option value="all">Todas</option>
          <option value="available">Disponibles</option>
          <option value="unavailable">Ocupadas</option>
          <option value="unknown">Sin confirmar</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Ubicación
        <select value={filters.location} onChange={(event) => patch({ location: event.target.value })} className="h-11 rounded-arcade-control border-2 border-arcade-ink bg-white px-2.5 text-base">
          <option value="">Todas</option>
          {towns.map((town) => <option key={town} value={town}>{town}</option>)}
        </select>
      </label>
      <NumberSelect label="Calificación mínima" value={filters.minRating} options={[4.5, 4.8, 4.9]} onChange={(minRating) => patch({ minRating })} format={(value) => `${value.toLocaleString("es-AR")} o más`} />
      <NumberSelect label="Camas" value={filters.minBeds} options={[4, 5, 6, 7, 8]} onChange={(minBeds) => patch({ minBeds })} />
      <NumberSelect label="Baños" value={filters.minBathrooms} options={[2, 3]} onChange={(minBathrooms) => patch({ minBathrooms })} />
      <NumberSelect label="Capacidad" value={filters.minCapacity} options={[6, 7, 8, 10]} onChange={(minCapacity) => patch({ minCapacity })} format={(value) => `${value} personas o más`} />
      <div className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2 lg:col-span-1">
        Servicios y condiciones
        <div className="flex flex-wrap gap-1.5">
          {AMENITY_FILTERS.map(({ key, label }) => (
            <Chip
              key={key}
              active={filters.amenities.includes(key)}
              onClick={() => patch({ amenities: filters.amenities.includes(key) ? filters.amenities.filter((item) => item !== key) : [...filters.amenities, key] })}
            >
              {label}
            </Chip>
          ))}
          <Chip active={filters.freeCancellation} onClick={() => patch({ freeCancellation: !filters.freeCancellation })}>Cancelación gratis</Chip>
        </div>
      </div>
      <p className="text-xs text-arcade-muted sm:col-span-2 lg:col-span-4">
        Los datos sin confirmar no excluyen una quinta: solo se descarta si la publicación contradice el filtro.
      </p>
    </div>
  );
}

export function QuintasExplorer() {
  const state = useQuintas();
  const { settings, votes, participants, presentIds, rows, voter, hydrated, updateSettings, updateVotes } = state;
  const [view, setView] = useState<View>("cards");
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortKey>("score");
  const [showFilters, setShowFilters] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const context = { guests: settings.guests, usdRate: settings.usdRate };
  const visible = sortRows(rows.filter((row) => matchesFilters(row.quinta, filters, context)), sort);
  const activeFilters = countActiveFilters(filters);
  const myFavorites = voter ? votes.favorites[voter.id] ?? [] : [];
  const myDiscards = voter ? votes.discarded[voter.id] ?? [] : [];
  const compareRows = settings.compare.flatMap((id) => rows.find((row) => row.quinta.id === id) ?? []);
  const detailRow = rows.find((row) => row.quinta.id === detailId) ?? null;

  const favorite = (id: string) => {
    if (!voter) {
      document.getElementById("votes-title")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    updateVotes((current) => toggleFavorite(current, voter.id, id));
  };

  const actionsFor = (id: string): CardActions => ({
    isFavorite: myFavorites.includes(id),
    isDiscarded: myDiscards.includes(id),
    inCompare: settings.compare.includes(id),
    guests: settings.guests,
    onFavorite: () => favorite(id),
    onCompare: () => updateSettings({ compare: toggleCompare(settings.compare, id) }),
    onDetails: () => setDetailId(id),
  });

  const featured = useMemo(() => {
    const candidates = rows.filter((row) => row.quinta.availability === "available");
    const pick = (value: (row: QuintaRow) => number | null) =>
      candidates.reduce<QuintaRow | null>((best, row) => {
        const own = value(row);
        if (own === null) return best;
        const current = best ? value(best) : null;
        return current === null || own > current ? row : best;
      }, null);
    const top = ranking(votes, presentIds)[0];
    const groupPick = top && top.voters.length >= 2 ? rows.find((row) => row.quinta.id === top.quintaId) : undefined;
    const picks: [string, QuintaRow | null | undefined][] = [
      ["Más económica", pick((row) => (row.perPerson === null ? null : -row.perPerson))],
      ["Mejor relación precio-prestaciones", pick((row) => row.score.score)],
      ["Mejor calificada", pick((row) => row.score.breakdown.rating)],
      ["Favorita del grupo", groupPick],
    ];
    const merged = new Map<string, { row: QuintaRow; badges: string[] }>();
    for (const [badge, row] of picks) {
      if (!row) continue;
      const entry = merged.get(row.quinta.id) ?? { row, badges: [] };
      entry.badges.push(badge);
      merged.set(row.quinta.id, entry);
    }
    return [...merged.values()];
  }, [rows, votes, presentIds]);

  return (
    <main className="mx-auto flex w-full max-w-[90rem] flex-col gap-8 [&>*]:min-w-0 px-3 pt-6 pb-16 sm:px-5 lg:px-8">
      <TripHeader state={state} />

      <section aria-labelledby="featured-title" className="flex flex-col gap-4">
        <h2 id="featured-title" className="font-display text-4xl leading-none text-arcade-text sm:text-5xl">Las que más pintan</h2>
        <div className={cn("grid gap-5 sm:grid-cols-2", featured.length >= 3 ? "xl:grid-cols-4" : "lg:grid-cols-[repeat(2,minmax(0,26rem))]")}>
          {featured.map(({ row, badges }, index) => (
            <QuintaCard key={row.quinta.id} row={row} actions={actionsFor(row.quinta.id)} badge={badges.join(" · ")} priority={index < 2} />
          ))}
        </div>
        {!featured.some(({ badges }) => badges.includes("Favorita del grupo")) && (
          <p className="text-sm text-arcade-muted">La favorita del grupo aparece cuando una quinta junta al menos 2 votos.</p>
        )}
      </section>

      <section aria-labelledby="explore-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="explore-title" className="font-display text-4xl leading-none text-arcade-text sm:text-5xl">Explorar</h2>
          <div role="tablist" aria-label="Vista" className="surface-light arcade-edge flex rounded-full p-1 shadow-arcade-sm">
            {VIEWS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={view === key}
                onClick={() => setView(key)}
                className={cn(
                  "flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold transition-colors sm:px-4",
                  view === key ? "bg-arcade-ink text-arcade-cream" : "hover:bg-arcade-yellow/40",
                )}
              >
                <Icon className="size-4.5" aria-hidden />
                <span className={cn(view !== key && "sr-only sm:not-sr-only")}>{label}</span>
                {key === "compare" && settings.compare.length > 0 && (
                  <span className="rounded-full bg-arcade-yellow px-1.5 text-xs font-bold text-arcade-ink">{settings.compare.length}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {view !== "compare" && (
          <div className="surface-light arcade-edge flex flex-col gap-3 rounded-arcade-card p-3 shadow-arcade-sm sm:p-4">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex h-11 min-w-0 flex-1 basis-56 items-center gap-2 rounded-full border-2 border-arcade-ink bg-white px-3.5 focus-within:border-arcade-violet">
                <Search className="size-4.5 shrink-0 text-arcade-muted" aria-hidden />
                <span className="sr-only">Buscar quinta</span>
                <input
                  type="search"
                  value={filters.query}
                  onChange={(event) => setFilters({ ...filters, query: event.target.value })}
                  placeholder="Buscar por nombre o lugar"
                  className="min-w-0 flex-1 bg-transparent text-base outline-none"
                />
              </label>
              <label className="flex h-11 items-center gap-2 rounded-full border-2 border-arcade-ink bg-white pr-1 pl-3.5 text-sm font-semibold">
                Ordenar
                <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)} className="h-9 rounded-full bg-arcade-cream px-2 text-base font-normal">
                  {SORTS.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <button
                type="button"
                onClick={() => setShowFilters((open) => !open)}
                aria-expanded={showFilters}
                className={cn("flex h-11 items-center gap-2 rounded-full border-2 border-arcade-ink px-3.5 font-semibold", showFilters ? "bg-arcade-ink text-arcade-cream" : "bg-white")}
              >
                <SlidersHorizontal className="size-4.5" aria-hidden />
                Filtros
                {activeFilters > 0 && <span className="rounded-full bg-arcade-yellow px-1.5 text-xs font-bold text-arcade-ink">{activeFilters}</span>}
              </button>
              {activeFilters > 0 && (
                <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="flex h-11 items-center gap-1.5 rounded-full px-3 font-semibold underline-offset-2 hover:underline">
                  <X className="size-4" aria-hidden /> Limpiar
                </button>
              )}
            </div>
            {showFilters && <FiltersPanel filters={filters} setFilters={setFilters} />}
            <p className="text-sm text-arcade-muted" aria-live="polite">
              {visible.length} de {rows.length} quintas
            </p>
          </div>
        )}

        {view !== "compare" && visible.length === 0 ? (
          <div className="surface-light arcade-edge flex flex-col items-center gap-3 rounded-arcade-card px-6 py-12 text-center shadow-arcade">
            <SearchX className="size-10 text-arcade-violet" aria-hidden />
            <p className="text-lg font-bold">Ninguna quinta cumple esos filtros</p>
            <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="arcade-press h-11 rounded-arcade-control border-2 border-arcade-ink bg-arcade-yellow px-4 font-bold shadow-arcade-sm">
              Limpiar filtros
            </button>
          </div>
        ) : view === "cards" ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {visible.map((row) => <QuintaCard key={row.quinta.id} row={row} actions={actionsFor(row.quinta.id)} />)}
          </div>
        ) : view === "table" ? (
          <QuintasTable rows={visible} onDetails={setDetailId} />
        ) : view === "compare" ? (
          <Comparator
            rows={compareRows}
            guests={settings.guests}
            onRemove={(id) => updateSettings({ compare: toggleCompare(settings.compare, id) })}
            onDetails={setDetailId}
          />
        ) : (
          <QuintasMap rows={visible} onDetails={setDetailId} />
        )}
      </section>

      {hydrated ? (
        <GroupVotes
          participants={participants}
          votes={votes}
          voter={voter}
          onSelectVoter={(voterId) => updateSettings({ voterId })}
          onDetails={setDetailId}
        />
      ) : (
        <div className="h-64 animate-pulse rounded-arcade-card bg-arcade-raised" aria-label="Cargando votación" />
      )}

      <div className="grid gap-8 xl:grid-cols-[3fr_2fr] [&>*]:min-w-0">
        <BudgetCalculator rows={rows} settings={settings} updateSettings={updateSettings} />
        <ScoreWeights weights={settings.weights} onChange={(weights) => updateSettings({ weights })} />
      </div>

      <DetailSheet
        row={detailRow}
        guests={settings.guests}
        usdRate={settings.usdRate}
        votes={votes}
        voter={voter}
        participants={participants}
        isFavorite={detailId !== null && myFavorites.includes(detailId)}
        isDiscarded={detailId !== null && myDiscards.includes(detailId)}
        inCompare={detailId !== null && settings.compare.includes(detailId)}
        onClose={() => setDetailId(null)}
        onFavorite={() => detailId && favorite(detailId)}
        onDiscard={() => voter && detailId && updateVotes((current) => toggleDiscard(current, voter.id, detailId))}
        onCompare={() => detailId && updateSettings({ compare: toggleCompare(settings.compare, detailId) })}
        updateVotes={updateVotes}
      />
    </main>
  );
}
