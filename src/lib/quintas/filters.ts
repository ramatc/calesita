import type { Amenities, Availability, Quinta } from "@/content/quintas";
import { perPersonArs, type PriceContext } from "@/lib/quintas/pricing";

export type AmenityFilter = keyof Pick<Amenities, "pool" | "grill" | "quincho" | "airConditioning">;

export type Filters = {
  query: string;
  maxPerPerson: number | null;
  availability: Availability | "all";
  location: string;
  minBeds: number;
  minBathrooms: number;
  minCapacity: number;
  minRating: number;
  amenities: readonly AmenityFilter[];
  freeCancellation: boolean;
};

export const EMPTY_FILTERS: Filters = {
  query: "",
  maxPerPerson: null,
  availability: "all",
  location: "",
  minBeds: 0,
  minBathrooms: 0,
  minCapacity: 0,
  minRating: 0,
  amenities: [],
  freeCancellation: false,
};

export const SORTS = [
  { key: "score", label: "Conveniencia" },
  { key: "price", label: "Precio por persona" },
  { key: "rating", label: "Calificación" },
  { key: "beds", label: "Camas" },
  { key: "votes", label: "Votos" },
] as const;

export type SortKey = (typeof SORTS)[number]["key"];

const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export function countActiveFilters(filters: Filters): number {
  return (Object.keys(EMPTY_FILTERS) as (keyof Filters)[]).filter((key) => {
    const value = filters[key];
    return Array.isArray(value) ? value.length > 0 : value !== EMPTY_FILTERS[key];
  }).length;
}

/**
 * A numeric filter only drops a quinta when the data contradicts it: unknown values pass
 * and are flagged "Sin confirmar" in the UI, so missing data is never a silent rejection.
 */
export function matchesFilters(
  quinta: Quinta,
  filters: Filters,
  context: Pick<PriceContext, "guests" | "usdRate">,
): boolean {
  const query = normalize(filters.query);
  if (query && !normalize(`${quinta.name} ${quinta.location} ${quinta.source}`).includes(query)) return false;
  if (filters.availability !== "all" && quinta.availability !== filters.availability) return false;
  if (filters.location && !normalize(quinta.location).includes(normalize(filters.location))) return false;

  const perPerson = perPersonArs(quinta, context);
  if (filters.maxPerPerson !== null && perPerson !== null && perPerson > filters.maxPerPerson) return false;
  if (filters.minBeds && quinta.beds !== null && quinta.beds < filters.minBeds) return false;
  if (filters.minBathrooms && quinta.bathrooms !== null && quinta.bathrooms < filters.minBathrooms) return false;
  if (filters.minCapacity && quinta.capacityMax !== null && quinta.capacityMax < filters.minCapacity) return false;
  if (filters.minRating && quinta.rating && quinta.rating.value < filters.minRating) return false;
  if (filters.amenities.some((key) => quinta.amenities[key] === false)) return false;
  if (filters.freeCancellation && !quinta.freeCancellationUntil) return false;
  return true;
}

/** Town names for the location filter, taken from the data. */
export function locationOptions(quintas: readonly Quinta[]): string[] {
  const towns = quintas
    .filter((quinta) => quinta.coords)
    .map((quinta) => quinta.location.replace(/\s*\(.*\)$/, "").replace(/^Panamericana.*$/, "Pilar"));
  return [...new Set(towns)].sort((a, b) => a.localeCompare(b, "es"));
}
