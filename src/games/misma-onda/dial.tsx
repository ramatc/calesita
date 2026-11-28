"use client";

import { DIAL_MAX, DIAL_MIN, SCORING_ZONES } from "@/games/misma-onda/logic";
import { cn } from "@/lib/utils";

const ZONE_CLASSES = ["bg-brand-yellow", "bg-brand-pink", "bg-primary"] as const;

type DialProps = {
  left: string;
  right: string;
  /** Shown only to the psychic and on reveal. */
  target?: number;
  /** The team's guess, once there is one to show. */
  dial?: number;
  /** Lets the team move the dial. */
  onChange?: (value: number) => void;
};

function toPercent(value: number) {
  return ((value - DIAL_MIN) / (DIAL_MAX - DIAL_MIN)) * 100;
}

/** A straight dial: the two ends of the spectrum, the hidden zones, and the team's guess. */
export function Dial({ left, right, target, dial, onChange }: DialProps) {
  return (
    <div className="flex flex-col gap-3 rounded-arcade-panel bg-card p-4 arcade-edge">
      <div className="flex items-start justify-between gap-4 text-xl font-bold">
        <span>← {left}</span>
        <span className="text-right">{right} →</span>
      </div>
      <div className="relative h-14 overflow-hidden rounded-full bg-secondary">
        {target !== undefined &&
          [...SCORING_ZONES].reverse().map((zone, index) => {
            const from = toPercent(Math.max(DIAL_MIN, target - zone.maxDistance - 0.5));
            const to = toPercent(Math.min(DIAL_MAX, target + zone.maxDistance + 0.5));
            return (
              <div
                key={zone.points}
                aria-hidden
                className={cn(
                  "absolute inset-y-0 flex items-center justify-center text-sm font-bold text-brand-ink",
                  ZONE_CLASSES[SCORING_ZONES.length - 1 - index],
                )}
                style={{ left: `${from}%`, width: `${to - from}%` }}
              >
                {zone.points === SCORING_ZONES[0].points ? zone.points : null}
              </div>
            );
          })}
        {dial !== undefined && (
          <div
            aria-hidden
            className="absolute inset-y-0 w-1.5 -translate-x-1/2 bg-foreground"
            style={{ left: `${toPercent(dial)}%` }}
          />
        )}
      </div>
      {onChange && dial !== undefined && (
        <input
          type="range"
          min={DIAL_MIN}
          max={DIAL_MAX}
          value={dial}
          aria-label={`Dial entre ${left} y ${right}`}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-11 w-full accent-[var(--brand-yellow)]"
        />
      )}
    </div>
  );
}
