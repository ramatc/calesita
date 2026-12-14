"use client";

import { Calculator, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { TRIP } from "@/content/quintas";
import { computeBudget } from "@/lib/quintas/budget";
import { exceedsCapacity, formatArs, rentArs } from "@/lib/quintas/pricing";
import type { TripSettings } from "@/lib/quintas/settings";

import type { QuintaRow } from "./use-quintas";

const COLORS = ["var(--arcade-violet)", "var(--arcade-turquoise)", "var(--arcade-orange)", "var(--arcade-pink)", "var(--arcade-yellow)", "var(--arcade-sky)"];

function MoneyInput({ label, value, onChange, hint }: { label: string; value: number; onChange: (value: number) => void; hint?: string }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold">
      {label}
      <span className="flex h-11 items-center rounded-arcade-control border-2 border-arcade-ink bg-white px-2.5 focus-within:border-arcade-violet">
        <span className="text-arcade-muted" aria-hidden>$</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          step={1000}
          value={value || ""}
          placeholder="0"
          onChange={(event) => onChange(Math.max(0, Number(event.target.value) || 0))}
          className="w-full min-w-0 bg-transparent px-1.5 text-base outline-none"
          data-tabular
        />
      </span>
      {hint && <span className="text-xs font-normal text-arcade-muted">{hint}</span>}
    </label>
  );
}

export function BudgetCalculator({
  rows,
  settings,
  updateSettings,
}: {
  rows: readonly QuintaRow[];
  settings: TripSettings;
  updateSettings: (patch: Partial<TripSettings>) => void;
}) {
  const priced = rows.filter((row) => row.total !== null && row.quinta.availability !== "unavailable");
  const [selectedId, setSelectedId] = useState(priced[0]?.quinta.id ?? "");
  const [rentOverride, setRentOverride] = useState<number | null>(null);
  const selected = priced.find((row) => row.quinta.id === selectedId) ?? priced[0];

  if (!selected) return null;
  const { quinta } = selected;
  const listedRent = rentArs(quinta, settings.usdRate) ?? 0;
  const rent = rentOverride ?? listedRent;
  const budget = computeBudget({
    guests: settings.guests,
    nights: TRIP.nights,
    rent,
    cleaning: quinta.cleaningArs,
    food: settings.food,
    drinks: settings.drinks,
    transport: settings.transport,
    other: settings.other,
    bookingShare: quinta.bookingShare ?? 0,
    deposit: (quinta.depositUsd ?? 0) * settings.usdRate,
  });
  const visible = budget.lines.filter((line) => line.amount > 0);

  return (
    <section aria-labelledby="budget-title" className="surface-light arcade-edge flex flex-col gap-5 rounded-arcade-card p-5 shadow-arcade">
      <div>
        <h2 id="budget-title" className="flex items-center gap-2 font-display text-4xl leading-none"><Calculator className="size-7" aria-hidden /> Presupuesto</h2>
        <p className="text-arcade-muted">Se recalcula solo. El depósito se devuelve, por eso va aparte del total.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
          Quinta
          <select
            value={quinta.id}
            onChange={(event) => {
              setSelectedId(event.target.value);
              setRentOverride(null);
            }}
            className="h-11 rounded-arcade-control border-2 border-arcade-ink bg-white px-2.5 text-base"
          >
            {priced.map((row) => <option key={row.quinta.id} value={row.quinta.id}>{row.quinta.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Personas
          <input
            type="number"
            min={1}
            max={20}
            value={settings.guests}
            onChange={(event) => updateSettings({ guests: Math.min(20, Math.max(1, Number(event.target.value) || 1)) })}
            className="h-11 rounded-arcade-control border-2 border-arcade-ink bg-white px-2.5 text-base"
            data-tabular
          />
        </label>
        <MoneyInput label="Tipo de cambio (USD)" value={settings.usdRate} onChange={(usdRate) => usdRate > 0 && updateSettings({ usdRate })} />
        <MoneyInput
          label="Alquiler"
          value={rent}
          onChange={setRentOverride}
          hint={quinta.price?.currency === "USD" ? `USD ${quinta.price.amount}${quinta.cleaningArs === 0 ? ", con limpieza incluida" : ""}` : "Precio de la publicación"}
        />
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Limpieza
          <span className="flex h-11 items-center rounded-arcade-control border-2 border-dashed border-arcade-ink/40 px-2.5 text-base" data-tabular>
            {quinta.cleaningArs ? formatArs(quinta.cleaningArs) : "Incluida"}
          </span>
          <span className="text-xs font-normal text-arcade-muted">Sale de la publicación; no se suma dos veces.</span>
        </label>
        <MoneyInput label="Comida" value={settings.food} onChange={(food) => updateSettings({ food })} />
        <MoneyInput label="Bebidas" value={settings.drinks} onChange={(drinks) => updateSettings({ drinks })} />
        <MoneyInput label="Transporte" value={settings.transport} onChange={(transport) => updateSettings({ transport })} />
        <MoneyInput label="Otros gastos" value={settings.other} onChange={(other) => updateSettings({ other })} />
      </div>

      {exceedsCapacity(quinta, settings.guests) && (
        <p role="alert" className="flex items-center gap-2 rounded-arcade-control border-2 border-arcade-ink bg-arcade-pink/40 px-3 py-2 font-semibold">
          <TriangleAlert className="size-5 shrink-0" aria-hidden />
          Son {settings.guests} y {quinta.name} admite hasta {quinta.capacityMax}.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-arcade-card border-2 border-arcade-ink bg-arcade-yellow p-4 shadow-arcade-sm">
          <p className="text-sm font-bold">Por persona</p>
          <p className="text-3xl font-extrabold" data-tabular>{formatArs(budget.perPerson)}</p>
          <p className="text-sm" data-tabular>{formatArs(budget.perPersonPerNight)} por noche</p>
        </div>
        <div className="rounded-arcade-card border-2 border-arcade-ink bg-white p-4">
          <p className="text-sm font-bold">Total del grupo</p>
          <p className="text-3xl font-extrabold" data-tabular>{formatArs(budget.groupTotal)}</p>
          <p className="text-sm text-arcade-muted">Gastos definitivos</p>
        </div>
        <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 rounded-arcade-card border-2 border-arcade-ink bg-white p-4 text-sm" data-tabular>
          <dt>Para reservar</dt><dd className="text-right font-bold">{quinta.bookingShare === null ? "Sin confirmar" : formatArs(budget.toBook)}</dd>
          <dt>Saldo pendiente</dt><dd className="text-right font-bold">{formatArs(budget.remaining)}</dd>
          <dt>Depósito reembolsable</dt><dd className="text-right font-bold">{quinta.depositUsd === null ? "Sin confirmar" : formatArs(budget.deposit)}</dd>
        </dl>
      </div>

      {budget.groupTotal > 0 && (
        <figure className="flex flex-col gap-2">
          <figcaption className="text-sm font-bold">Desglose</figcaption>
          <div className="flex h-5 overflow-hidden rounded-full border-2 border-arcade-ink" role="img" aria-label={visible.map((line) => `${line.label} ${formatArs(line.amount)}`).join(", ")}>
            {visible.map((line) => (
              <span
                key={line.key}
                className="h-full transition-[width] duration-500 not-last:border-r-2 not-last:border-arcade-ink"
                style={{ width: `${(line.amount / budget.groupTotal) * 100}%`, backgroundColor: COLORS[budget.lines.indexOf(line) % COLORS.length] }}
              />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {visible.map((line) => (
              <li key={line.key} className="flex items-center gap-1.5">
                <span className="size-3 rounded-full border-2 border-arcade-ink" style={{ backgroundColor: COLORS[budget.lines.indexOf(line) % COLORS.length] }} aria-hidden />
                {line.label} <span className="font-semibold" data-tabular>{formatArs(line.amount)}</span>
                <span className="text-arcade-muted">({Math.round((line.amount / budget.groupTotal) * 100)}%)</span>
              </li>
            ))}
          </ul>
        </figure>
      )}
    </section>
  );
}
