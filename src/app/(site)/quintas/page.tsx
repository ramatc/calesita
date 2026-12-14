import type { Metadata } from "next";

import { perPerson, QUINTAS, TRIP, type Quinta } from "@/content/quintas";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Quintas",
  description: "Comparación de quintas para las vacaciones del 6 al 9 de febrero.",
};

const ars = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

const AVAILABILITY: Record<Quinta["availability"], { label: string; className: string }> = {
  available: { label: "Disponible", className: "bg-arcade-yellow text-arcade-ink" },
  unavailable: { label: "Ocupada", className: "bg-destructive text-white" },
  unknown: { label: "Sin confirmar", className: "bg-secondary" },
};

function QuintaCard({ quinta }: { quinta: Quinta }) {
  const status = AVAILABILITY[quinta.availability];
  const rows = [
    ["Capacidad", quinta.capacity],
    ["Dormitorios", quinta.bedrooms ?? "Sin datos"],
    ["Camas", quinta.beds],
    ["Baños", quinta.bathrooms],
    ["Pileta", quinta.pool],
    ["Calificación", quinta.rating ?? "—"],
    ["Cancelación", quinta.cancellation ?? "—"],
  ] as const;

  return (
    <article
      className={cn(
        "arcade-edge flex flex-col gap-4 rounded-arcade-panel bg-card p-5",
        quinta.availability === "unavailable" && "opacity-70",
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        <span className={cn("rounded-full px-2.5 py-0.5", status.className)}>{status.label}</span>
        <span className="text-muted-foreground">{quinta.source}</span>
        {quinta.badge && <span className="rounded-full border-2 border-arcade-ink px-2.5 py-0.5">{quinta.badge}</span>}
      </div>
      <div>
        <h2 className="font-display text-3xl leading-tight">{quinta.name}</h2>
        <p className="text-muted-foreground">{quinta.location}</p>
      </div>
      <div>
        {quinta.totalArs !== null ? (
          <>
            <p className="font-display text-4xl text-arcade-yellow" data-tabular>{ars.format(quinta.totalArs)}</p>
            <p className="text-sm">≈ {ars.format(perPerson(quinta.totalArs))} por persona</p>
          </>
        ) : (
          <p className="font-display text-2xl">Sin precio</p>
        )}
        <p className="text-sm text-muted-foreground">{quinta.priceLabel}</p>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-semibold text-muted-foreground">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="flex flex-col gap-1 text-sm">
        {quinta.highlights.map((item) => <li key={item}>✓ {item}</li>)}
        {quinta.watchOuts.map((item) => <li key={item} className="text-muted-foreground">⚠ {item}</li>)}
      </ul>
      <div className="mt-auto flex flex-wrap gap-3 font-semibold">
        <a href={quinta.url} target="_blank" rel="noreferrer" className="underline">Ver publicación</a>
        {quinta.videoUrl && <a href={quinta.videoUrl} target="_blank" rel="noreferrer" className="underline">Ver video</a>}
      </div>
    </article>
  );
}

export default function QuintasPage() {
  const sorted = [...QUINTAS].sort((a, b) => {
    const rank = { available: 0, unknown: 1, unavailable: 2 } as const;
    return rank[a.availability] - rank[b.availability] || (a.totalArs ?? Infinity) - (b.totalArs ?? Infinity);
  });

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-8 sm:px-5">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-6xl leading-none">Quintas</h1>
        <p className="text-lg">
          {TRIP.dates} · {TRIP.guests} personas · precios totales con limpieza, ordenados de menor a mayor.
        </p>
        <p className="text-sm text-muted-foreground">
          Airbnb cotiza en USD: convertido con {TRIP.rateNote}. Las de Alquileres Pilar piden seña del 50% y
          depósito de USD 300; ingreso 10 h y salida 20 h.
        </p>
      </header>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sorted.map((quinta) => <QuintaCard key={quinta.id} quinta={quinta} />)}
      </div>
    </main>
  );
}
