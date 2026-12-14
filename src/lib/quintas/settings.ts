import { TRIP } from "@/content/quintas";
import { CRITERIA, DEFAULT_WEIGHTS, type Weights } from "@/lib/quintas/score";
import { createPersistentStore } from "@/lib/storage";

/** The group's own assumptions, remembered on this device. */
export type TripSettings = {
  guests: number;
  usdRate: number;
  weights: Weights;
  food: number;
  drinks: number;
  transport: number;
  other: number;
  /** Who is using this device to vote. */
  voterId: string | null;
  compare: string[];
};

export const MAX_COMPARE = 4;

export const DEFAULT_SETTINGS: TripSettings = {
  guests: TRIP.defaultGuests,
  usdRate: TRIP.defaultUsdRate,
  weights: DEFAULT_WEIGHTS,
  food: 0,
  drinks: 0,
  transport: 0,
  other: 0,
  voterId: null,
  compare: [],
};

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

export function isTripSettings(value: unknown): value is TripSettings {
  if (typeof value !== "object" || value === null) return false;
  const settings = value as Partial<TripSettings>;
  return (
    isNumber(settings.guests) &&
    isNumber(settings.usdRate) &&
    typeof settings.weights === "object" &&
    settings.weights !== null &&
    CRITERIA.every(({ key }) => isNumber((settings.weights as Weights)[key])) &&
    [settings.food, settings.drinks, settings.transport, settings.other].every(isNumber) &&
    (settings.voterId === null || typeof settings.voterId === "string") &&
    Array.isArray(settings.compare) &&
    settings.compare.every((id) => typeof id === "string")
  );
}

export const settingsStore = createPersistentStore<TripSettings>({
  key: "calesita:quintas-settings",
  version: 1,
  fallback: DEFAULT_SETTINGS,
  validate: isTripSettings,
});

export function toggleCompare(compare: readonly string[], id: string): string[] {
  if (compare.includes(id)) return compare.filter((item) => item !== id);
  return [...compare, id].slice(-MAX_COMPARE);
}
