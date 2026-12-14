import { TRIP, type Quinta } from "@/content/quintas";
import { distanceKm, perPersonArs, type PriceContext } from "@/lib/quintas/pricing";

export const CRITERIA = [
  { key: "price", label: "Precio", help: "Por persona: la más barata disponible vale 100 y la más cara 0." },
  { key: "comfort", label: "Comodidad", help: "Camas por persona (60%) y una ducha cada 3 personas (40%)." },
  { key: "facilities", label: "Instalaciones", help: "Pileta, parrilla, quincho, aire y WiFi confirmados, sobre los datos conocidos." },
  { key: "rating", label: "Calificación", help: "Nota ajustada por cantidad de reseñas: 4,0 vale 0 y 5,0 vale 100." },
  { key: "location", label: "Ubicación", help: "Distancia al Obelisco: 30 km o menos vale 100, 80 km o más vale 0." },
  { key: "cancellation", label: "Cancelación", help: "Días de cancelación gratis antes del viaje: 30 o más vale 100." },
] as const;

export type CriterionKey = (typeof CRITERIA)[number]["key"];
export type Weights = Record<CriterionKey, number>;

export const DEFAULT_WEIGHTS: Weights = {
  price: 30,
  comfort: 20,
  facilities: 20,
  rating: 15,
  location: 10,
  cancellation: 5,
};

/** Each criterion from 0 to 1, or null when the data is missing. */
export type Breakdown = Record<CriterionKey, number | null>;

export type ScoreResult = {
  /** 0–100 over the known criteria only; null when nothing is known. */
  score: number | null;
  /** Share of the total weight backed by data, 0–1. */
  completeness: number;
  breakdown: Breakdown;
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function priceScore(quinta: Quinta, pool: readonly Quinta[], context: Pick<PriceContext, "guests" | "usdRate">): number | null {
  const own = perPersonArs(quinta, context);
  if (own === null) return null;
  const prices = pool.flatMap((item) => {
    const price = item.availability === "unavailable" ? null : perPersonArs(item, context);
    return price === null ? [] : [price];
  });
  const min = Math.min(...prices, own);
  const max = Math.max(...prices, own);
  return max === min ? 1 : clamp((max - own) / (max - min));
}

function comfortScore(quinta: Quinta, guests: number): number | null {
  if (quinta.beds === null || quinta.bathrooms === null) return null;
  const bedRatio = clamp(quinta.beds / guests);
  const bathRatio = clamp(quinta.bathrooms / Math.max(1, guests / 3));
  return bedRatio * 0.6 + bathRatio * 0.4;
}

function facilitiesScore(quinta: Quinta): number | null {
  const { pool, grill, quincho, airConditioning, wifi } = quinta.amenities;
  const known = [pool, grill, quincho, airConditioning, wifi].filter((value) => value !== null);
  if (known.length === 0) return null;
  return known.filter(Boolean).length / known.length;
}

/** Shrinks small samples toward 4.5 so six perfect reviews do not beat a hundred great ones. */
function ratingScore(quinta: Quinta): number | null {
  if (!quinta.rating) return null;
  const prior = 10;
  const adjusted = (quinta.rating.value * quinta.rating.count + 4.5 * prior) / (quinta.rating.count + prior);
  return clamp(adjusted - 4);
}

function locationScore(quinta: Quinta): number | null {
  const km = distanceKm(quinta);
  return km === null ? null : clamp(1 - (km - 30) / 50);
}

function cancellationScore(quinta: Quinta): number | null {
  if (!quinta.freeCancellationUntil) return null;
  const days = (Date.parse(TRIP.checkIn) - Date.parse(quinta.freeCancellationUntil)) / 86_400_000;
  return clamp(1 - days / 30);
}

export function scoreQuinta(
  quinta: Quinta,
  pool: readonly Quinta[],
  weights: Weights,
  context: Pick<PriceContext, "guests" | "usdRate">,
): ScoreResult {
  const breakdown: Breakdown = {
    price: priceScore(quinta, pool, context),
    comfort: comfortScore(quinta, context.guests),
    facilities: facilitiesScore(quinta),
    rating: ratingScore(quinta),
    location: locationScore(quinta),
    cancellation: cancellationScore(quinta),
  };
  let totalWeight = 0;
  let knownWeight = 0;
  let sum = 0;
  for (const { key } of CRITERIA) {
    const weight = Math.max(0, weights[key]);
    totalWeight += weight;
    const value = breakdown[key];
    if (value === null) continue;
    knownWeight += weight;
    sum += weight * value;
  }
  return {
    score: knownWeight === 0 ? null : Math.round((sum / knownWeight) * 100),
    completeness: totalWeight === 0 ? 0 : knownWeight / totalWeight,
    breakdown,
  };
}
