"use client";

import { MapPinOff } from "lucide-react";

import { CITY_CENTER } from "@/content/quintas";
import { distanceKm, formatArs } from "@/lib/quintas/pricing";
import { cn } from "@/lib/utils";

import type { QuintaRow } from "./use-quintas";

const WIDTH = 640;
const HEIGHT = 420;
const PAD = 48;

/**
 * A schematic map from approximate town coordinates: it shows relative distances,
 * not addresses. Each pin opens the town on Google Maps.
 */
export function QuintasMap({ rows, onDetails }: { rows: readonly QuintaRow[]; onDetails: (id: string) => void }) {
  const placed = rows.filter((row) => row.quinta.coords);
  const missing = rows.filter((row) => !row.quinta.coords);

  if (placed.length < 2) {
    return (
      <div className="surface-light arcade-edge flex flex-col items-center gap-2 rounded-arcade-card px-6 py-12 text-center shadow-arcade">
        <MapPinOff className="size-10 text-arcade-violet" aria-hidden />
        <p className="font-bold">No hay datos de ubicación suficientes para estas quintas.</p>
      </div>
    );
  }

  const points = [...placed.map((row) => row.quinta.coords!), CITY_CENTER];
  const lats = points.map((point) => point.lat);
  const lngs = points.map((point) => point.lng);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const scale = Math.min((WIDTH - PAD * 2) / (maxLng - minLng || 1), (HEIGHT - PAD * 2) / (maxLat - minLat || 1));
  const project = ({ lat, lng }: { lat: number; lng: number }) => ({
    x: PAD + (lng - minLng) * scale,
    y: PAD + (maxLat - lat) * scale,
  });
  const center = project(CITY_CENTER);

  return (
    <div className="surface-light arcade-edge flex flex-col gap-3 rounded-arcade-card p-4 shadow-arcade sm:p-5">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full rounded-arcade-control border-2 border-arcade-ink bg-[#e8f3e4]" role="group" aria-label="Mapa esquemático de las quintas">
        {[20, 40, 60, 80].map((km) => (
          <circle key={km} cx={center.x} cy={center.y} r={(km / 111) * scale} fill="none" stroke="var(--arcade-ink)" strokeOpacity={0.15} strokeDasharray="4 6" />
        ))}
        <g>
          <rect x={center.x - 6} y={center.y - 6} width={12} height={12} fill="var(--arcade-ink)" transform={`rotate(45 ${center.x} ${center.y})`} />
          <text x={center.x + 10} y={center.y + 4} className="fill-arcade-ink text-[13px] font-bold">CABA</text>
        </g>
        {placed.map((row, index) => {
          const { x, y } = project(row.quinta.coords!);
          const offset = (index % 2 === 0 ? -1 : 1) * 16;
          const available = row.quinta.availability === "available";
          return (
            <g
              key={row.quinta.id}
              role="button"
              tabIndex={0}
              aria-label={`${row.quinta.name}, ${row.quinta.location}, ${formatArs(row.perPerson)} por persona`}
              onClick={() => onDetails(row.quinta.id)}
              onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && onDetails(row.quinta.id)}
              className="cursor-pointer outline-none [&:focus-visible_circle]:stroke-arcade-violet [&:hover_circle]:fill-arcade-yellow"
            >
              <circle cx={x} cy={y} r={11} className={cn("stroke-arcade-ink stroke-2 transition-colors", available ? "fill-arcade-orange" : "fill-arcade-cream")} />
              <text x={x} y={y + 4} textAnchor="middle" className="pointer-events-none fill-arcade-ink text-[11px] font-bold">{index + 1}</text>
              <text x={x + 15} y={y + offset} className="pointer-events-none fill-arcade-ink text-[12px] font-semibold">
                {row.quinta.name.length > 26 ? `${row.quinta.name.slice(0, 25)}…` : row.quinta.name}
              </text>
            </g>
          );
        })}
      </svg>
      <ol className="grid gap-1.5 text-sm sm:grid-cols-2">
        {placed.map((row, index) => (
          <li key={row.quinta.id} className="flex items-center gap-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-arcade-ink bg-arcade-orange text-xs font-bold">{index + 1}</span>
            <a
              href={`https://www.google.com/maps/search/${encodeURIComponent(`${row.quinta.location}, Buenos Aires`)}`}
              target="_blank"
              rel="noreferrer"
              className="truncate underline-offset-2 hover:underline"
            >
              {row.quinta.location} · ≈ {distanceKm(row.quinta)} km
            </a>
          </li>
        ))}
      </ol>
      <p className="text-xs text-arcade-muted">
        Ubicaciones aproximadas al centro de cada localidad; los círculos marcan 20, 40, 60 y 80 km desde el Obelisco.
        {missing.length > 0 && ` Sin ubicación: ${missing.map((row) => row.quinta.name).join(", ")}.`}
      </p>
    </div>
  );
}
