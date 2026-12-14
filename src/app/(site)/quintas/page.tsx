import type { Metadata } from "next";

import { perPerson, QUINTAS, TRIP, type Quinta } from "@/content/quintas";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Quintas",
  description: "Comparación de quintas para las vacaciones del 6 al 9 de febrero.",
};

const ars = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

const AVAILABILITY: Record<Quinta["availability"], { label: string; className: string }> = {
  available: { label: "Disponible", className: "bg-emerald-100 text-emerald-900" },
  unavailable: { label: "Ocupada", className: "bg-red-100 text-red-900" },
  unknown: { label: "Sin confirmar", className: "bg-slate-100 text-slate-700" },
};

const RANK = { available: 0, unknown: 1, unavailable: 2 } as const;

const HEADERS = [
  "Quinta",
  "Estado",
  "Total",
  "Por persona",
  "Dorm.",
  "Camas",
  "Baños",
  "Capacidad",
  "Pileta",
  "Calificación",
  "Cancelación",
  "A favor",
  "En contra",
] as const;

function List({ items, className }: { items: readonly string[]; className?: string }) {
  return (
    <ul className={cn("flex min-w-48 flex-col gap-1", className)}>
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}

function Row({ quinta }: { quinta: Quinta }) {
  const status = AVAILABILITY[quinta.availability];

  return (
    <tr className={cn("border-t border-slate-200 align-top", quinta.availability === "unavailable" && "text-slate-500")}>
      <th scope="row" className="sticky left-0 min-w-56 bg-white p-3 text-left font-normal">
        <span className="block font-semibold text-slate-900">{quinta.name}</span>
        <span className="block text-slate-500">{quinta.location} · {quinta.source}</span>
        {quinta.badge && (
          <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900">
            {quinta.badge}
          </span>
        )}
        <span className="mt-1 flex gap-3 text-sm">
          <a href={quinta.url} target="_blank" rel="noreferrer" className="text-blue-700 underline">Publicación</a>
          {quinta.videoUrl && (
            <a href={quinta.videoUrl} target="_blank" rel="noreferrer" className="text-blue-700 underline">Video</a>
          )}
        </span>
      </th>
      <td className="p-3">
        <span className={cn("whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-semibold", status.className)}>
          {status.label}
        </span>
      </td>
      <td className="p-3">
        <span className="block whitespace-nowrap font-semibold text-slate-900 tabular-nums">
          {quinta.totalArs !== null ? ars.format(quinta.totalArs) : "—"}
        </span>
        <span className="block min-w-40 text-xs text-slate-500">{quinta.priceLabel}</span>
      </td>
      <td className="whitespace-nowrap p-3 tabular-nums">
        {quinta.totalArs !== null ? ars.format(perPerson(quinta.totalArs)) : "—"}
      </td>
      <td className="p-3 text-center">{quinta.bedrooms ?? "—"}</td>
      <td className="min-w-32 p-3">{quinta.beds}</td>
      <td className="min-w-24 p-3">{quinta.bathrooms}</td>
      <td className="min-w-28 p-3">{quinta.capacity}</td>
      <td className="min-w-32 p-3">{quinta.pool}</td>
      <td className="min-w-32 p-3">{quinta.rating ?? "—"}</td>
      <td className="min-w-32 p-3">{quinta.cancellation ?? "—"}</td>
      <td className="p-3"><List items={quinta.highlights} /></td>
      <td className="p-3"><List items={quinta.watchOuts} className="text-red-800" /></td>
    </tr>
  );
}

export default function QuintasPage() {
  const sorted = [...QUINTAS].sort(
    (a, b) => RANK[a.availability] - RANK[b.availability] || (a.totalArs ?? Infinity) - (b.totalArs ?? Infinity),
  );

  return (
    <main className="mx-auto w-full max-w-[96rem] px-3 py-8 font-sans sm:px-5">
      <div className="rounded-lg bg-white p-4 text-slate-800 shadow-sm sm:p-6">
        <h1 className="text-2xl font-bold text-slate-900">Comparación de quintas</h1>
        <p className="mt-1 text-slate-700">
          {TRIP.dates} · {TRIP.guests} personas · ordenadas por disponibilidad y precio total (limpieza incluida).
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Precios de Airbnb convertidos de USD con {TRIP.rateNote}. Alquileres Pilar pide seña del 50% y depósito
          de USD 300; ingreso 10 h, salida 20 h; sábanas y toallas no incluidas.
        </p>
        <div className="mt-5 overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-600">
              <tr>
                {HEADERS.map((header, index) => (
                  <th
                    key={header}
                    scope="col"
                    className={cn("whitespace-nowrap p-3 font-semibold", index === 0 && "sticky left-0 bg-slate-50")}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((quinta) => <Row key={quinta.id} quinta={quinta} />)}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
