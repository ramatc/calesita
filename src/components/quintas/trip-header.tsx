"use client";

import { CalendarDays, Coins, House, Minus, Moon, Plus, RefreshCw, Users, Wallet } from "lucide-react";
import type { ReactNode } from "react";

import { QUINTAS, TRIP } from "@/content/quintas";
import { formatArs, summarize } from "@/lib/quintas/pricing";

import type { QuintasState } from "./use-quintas";

const DATE = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function Stat({ icon, label, value, children }: { icon: ReactNode; label: string; value?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-arcade-card border-2 border-arcade-ink/15 bg-white/60 px-2.5 py-2 sm:gap-3 sm:px-3 sm:py-2.5">
      <span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-arcade-yellow min-[420px]:flex text-arcade-ink ring-2 ring-arcade-ink [&_svg]:size-4.5">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-arcade-muted">{label}</p>
        {value !== undefined && <p className="truncate text-base font-bold" data-tabular>{value}</p>}
        {children}
      </div>
    </div>
  );
}

export function TripHeader({ state }: { state: QuintasState }) {
  const { settings, updateSettings } = state;
  const summary = summarize(QUINTAS, { guests: settings.guests, usdRate: settings.usdRate });
  const setGuests = (guests: number) => updateSettings({ guests: Math.min(20, Math.max(1, guests)) });

  return (
    <header className="surface-light arcade-edge relative overflow-hidden rounded-arcade-panel p-5 shadow-arcade-lg sm:p-7">
      <div aria-hidden className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-arcade-yellow/50 blur-2xl" />
      <div className="relative flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-bold tracking-wide text-arcade-violet uppercase">Escapada con amigos</p>
          <h1 className="font-display text-5xl leading-[0.9] sm:text-7xl">{TRIP.title}</h1>
          <p className="max-w-2xl text-arcade-muted">
            Explorá, compará, votá y armá el presupuesto. Los votos y comentarios se guardan en este dispositivo.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-4 [&>*:first-child]:col-span-2 lg:[&>*:first-child]:col-span-1">
          <Stat icon={<CalendarDays />} label="Fechas" value={TRIP.dates} />
          <Stat icon={<Moon />} label="Duración" value={`${TRIP.nights} noches`} />
          <Stat icon={<Users />} label="Personas">
            <div className="mt-0.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setGuests(settings.guests - 1)}
                disabled={settings.guests <= 1}
                aria-label="Una persona menos"
                className="flex size-8 items-center justify-center rounded-full border-2 border-arcade-ink bg-white transition-transform hover:-translate-y-px active:translate-y-px disabled:opacity-40"
              >
                <Minus className="size-4" aria-hidden />
              </button>
              <output aria-live="polite" className="w-7 text-center text-lg font-bold" data-tabular>{settings.guests}</output>
              <button
                type="button"
                onClick={() => setGuests(settings.guests + 1)}
                disabled={settings.guests >= 20}
                aria-label="Una persona más"
                className="flex size-8 items-center justify-center rounded-full border-2 border-arcade-ink bg-white transition-transform hover:-translate-y-px active:translate-y-px disabled:opacity-40"
              >
                <Plus className="size-4" aria-hidden />
              </button>
            </div>
          </Stat>
          <Stat icon={<House />} label="Quintas disponibles" value={`${summary.availableCount} de ${QUINTAS.length}`} />
          <Stat icon={<Wallet />} label="Mínimo por persona" value={formatArs(summary.minPerPerson)} />
          <Stat icon={<Coins />} label="Promedio por persona" value={formatArs(summary.averagePerPerson)} />
          <Stat icon={<RefreshCw />} label="Última actualización" value={DATE.format(new Date(TRIP.updatedAt))} />
          <Stat icon={<span className="text-sm font-bold">US$</span>} label={TRIP.rateNote}>
            <label className="mt-0.5 flex items-center gap-1 text-base font-bold">
              <span aria-hidden>$</span>
              <span className="sr-only">Tipo de cambio en pesos por dólar</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={settings.usdRate}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (value > 0) updateSettings({ usdRate: value });
                }}
                className="w-24 rounded-arcade-control border-2 border-arcade-ink/30 bg-white px-1.5 py-0.5 focus-visible:border-arcade-violet focus-visible:outline-none"
                data-tabular
              />
            </label>
          </Stat>
        </div>
      </div>
    </header>
  );
}
