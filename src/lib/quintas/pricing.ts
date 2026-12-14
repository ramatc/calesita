import { CITY_CENTER, type Quinta } from "@/content/quintas";

export type PriceContext = { guests: number; usdRate: number; nights: number };

/** Rent in pesos for the trip, cleaning excluded. Null when the price is unknown. */
export function rentArs(quinta: Quinta, usdRate: number): number | null {
  if (!quinta.price) return null;
  return quinta.price.currency === "USD" ? quinta.price.amount * usdRate : quinta.price.amount;
}

/** What the stay costs in pesos: rent plus cleaning charged apart, counted once. */
export function stayTotalArs(quinta: Quinta, usdRate: number): number | null {
  const rent = rentArs(quinta, usdRate);
  return rent === null ? null : rent + quinta.cleaningArs;
}

export function perPersonArs(quinta: Quinta, { guests, usdRate }: Pick<PriceContext, "guests" | "usdRate">): number | null {
  const total = stayTotalArs(quinta, usdRate);
  return total === null || guests < 1 ? null : Math.round(total / guests);
}

export function perNightArs(quinta: Quinta, { usdRate, nights }: Pick<PriceContext, "usdRate" | "nights">): number | null {
  const total = stayTotalArs(quinta, usdRate);
  return total === null ? null : Math.round(total / nights);
}

export function exceedsCapacity(quinta: Quinta, guests: number): boolean {
  return quinta.capacityMax !== null && guests > quinta.capacityMax;
}

/** Straight-line kilometres from the city centre, from approximate coordinates. */
export function distanceKm(quinta: Quinta): number | null {
  if (!quinta.coords) return null;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(quinta.coords.lat - CITY_CENTER.lat);
  const dLng = rad(quinta.coords.lng - CITY_CENTER.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(CITY_CENTER.lat)) * Math.cos(rad(quinta.coords.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export type TripSummary = {
  availableCount: number;
  minPerPerson: number | null;
  averagePerPerson: number | null;
};

export function summarize(quintas: readonly Quinta[], context: Pick<PriceContext, "guests" | "usdRate">): TripSummary {
  const available = quintas.filter((quinta) => quinta.availability === "available");
  const prices = available.flatMap((quinta) => {
    const price = perPersonArs(quinta, context);
    return price === null ? [] : [price];
  });
  return {
    availableCount: available.length,
    minPerPerson: prices.length ? Math.min(...prices) : null,
    averagePerPerson: prices.length ? Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length) : null,
  };
}

const ars = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

export function formatArs(value: number | null): string {
  return value === null ? "Sin confirmar" : ars.format(value);
}
