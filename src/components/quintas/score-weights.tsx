"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";

import { CRITERIA, DEFAULT_WEIGHTS, type Weights } from "@/lib/quintas/score";

export function ScoreWeights({ weights, onChange }: { weights: Weights; onChange: (weights: Weights) => void }) {
  const total = CRITERIA.reduce((sum, { key }) => sum + weights[key], 0);

  return (
    <section aria-labelledby="weights-title" className="surface-light arcade-edge flex flex-col gap-4 rounded-arcade-card p-5 shadow-arcade">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="weights-title" className="flex items-center gap-2 font-display text-4xl leading-none"><SlidersHorizontal className="size-7" aria-hidden /> Índice de conveniencia</h2>
          <p className="max-w-xl text-arcade-muted">
            De 0 a 100. Cada criterio pesa lo que elijan. Si falta un dato, ese criterio no suma ni resta: el índice se marca con * y muestra qué parte de los datos tiene.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_WEIGHTS)}
          className="inline-flex h-11 items-center gap-2 rounded-arcade-control border-2 border-arcade-ink bg-white px-3.5 font-semibold hover:bg-arcade-cream"
        >
          <RotateCcw className="size-4" aria-hidden /> Restablecer
        </button>
      </div>
      <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {CRITERIA.map(({ key, label, help }) => {
          const share = total ? Math.round((weights[key] / total) * 100) : 0;
          return (
            <li key={key} className="flex flex-col gap-1">
              <label htmlFor={`weight-${key}`} className="flex items-baseline justify-between gap-2 font-semibold">
                {label}
                <span className="text-sm text-arcade-muted" data-tabular>{share}%</span>
              </label>
              <input
                id={`weight-${key}`}
                type="range"
                min={0}
                max={50}
                step={5}
                value={weights[key]}
                onChange={(event) => onChange({ ...weights, [key]: Number(event.target.value) })}
                className="h-11 w-full accent-arcade-violet"
                aria-describedby={`weight-help-${key}`}
              />
              <p id={`weight-help-${key}`} className="text-xs text-arcade-muted">{help}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
