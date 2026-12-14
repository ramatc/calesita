import { describe, expect, it } from "vitest";

import { getQuinta, QUINTAS, type Quinta } from "@/content/quintas";
import { computeBudget } from "@/lib/quintas/budget";
import { EMPTY_FILTERS, matchesFilters } from "@/lib/quintas/filters";
import { exceedsCapacity, perPersonArs, stayTotalArs, summarize } from "@/lib/quintas/pricing";
import { DEFAULT_WEIGHTS, scoreQuinta } from "@/lib/quintas/score";
import { toggleCompare } from "@/lib/quintas/settings";
import {
  addComment,
  countVoters,
  EMPTY_VOTES,
  isVotesState,
  ranking,
  toggleDiscard,
  toggleFavorite,
} from "@/lib/quintas/votes";

const context = { guests: 6, usdRate: 1700 };
const quinta = (id: string): Quinta => {
  const found = getQuinta(id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
};

describe("pricing", () => {
  it("converts USD with the exchange rate and adds cleaning charged apart once", () => {
    expect(stayTotalArs(quinta("exaltacion"), 1700)).toBe(935_000);
    expect(stayTotalArs(quinta("alpina"), 1700)).toBe(1_940_000);
    expect(stayTotalArs(quinta("alpina"), 2000)).toBe(1_940_000);
    expect(perPersonArs(quinta("los-quaras"), context)).toBe(127_500);
  });

  it("keeps unknown prices unknown", () => {
    expect(stayTotalArs(quinta("loma-verde"), 1700)).toBeNull();
    expect(perPersonArs(quinta("finca-paraiso"), context)).toBeNull();
  });

  it("summarizes only available quintas", () => {
    const summary = summarize(QUINTAS, context);
    expect(summary.availableCount).toBe(6);
    expect(summary.minPerPerson).toBe(127_500);
    expect(summary.averagePerPerson).toBeGreaterThan(summary.minPerPerson ?? 0);
  });

  it("warns when the group does not fit", () => {
    expect(exceedsCapacity(quinta("los-quaras"), 7)).toBe(true);
    expect(exceedsCapacity(quinta("los-quaras"), 6)).toBe(false);
    expect(exceedsCapacity(quinta("finca-paraiso"), 20)).toBe(false);
  });
});

describe("score", () => {
  it("scores between 0 and 100 with full completeness when all data exists", () => {
    const result = scoreQuinta(quinta("del-viso"), QUINTAS, DEFAULT_WEIGHTS, context);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.completeness).toBe(1);
  });

  it("excludes missing criteria instead of scoring them", () => {
    const result = scoreQuinta(quinta("alpina"), QUINTAS, DEFAULT_WEIGHTS, context);
    expect(result.breakdown.rating).toBeNull();
    expect(result.breakdown.cancellation).toBeNull();
    expect(result.completeness).toBeCloseTo(0.6);
  });

  it("returns no score when nothing is known", () => {
    const result = scoreQuinta(quinta("finca-paraiso"), QUINTAS, DEFAULT_WEIGHTS, context);
    expect(result.score).toBeNull();
    expect(result.completeness).toBe(0);
  });

  it("follows the weights", () => {
    const priceOnly = { ...DEFAULT_WEIGHTS, comfort: 0, facilities: 0, rating: 0, location: 0, cancellation: 0 };
    expect(scoreQuinta(quinta("los-quaras"), QUINTAS, priceOnly, context).score).toBe(100);
    expect(scoreQuinta(quinta("sheraton"), QUINTAS, priceOnly, context).score).toBe(0);
  });
});

describe("filters", () => {
  it("passes everything with no filters", () => {
    expect(QUINTAS.every((item) => matchesFilters(item, EMPTY_FILTERS, context))).toBe(true);
  });

  it("filters by budget, search and amenities without rejecting unknown data", () => {
    const cheap = { ...EMPTY_FILTERS, maxPerPerson: 160_000 };
    expect(matchesFilters(quinta("exaltacion"), cheap, context)).toBe(true);
    expect(matchesFilters(quinta("sheraton"), cheap, context)).toBe(false);
    expect(matchesFilters(quinta("finca-paraiso"), cheap, context)).toBe(true);
    expect(matchesFilters(quinta("benavidez"), { ...EMPTY_FILTERS, query: "benavidez" }, context)).toBe(true);
    expect(matchesFilters(quinta("alpina"), { ...EMPTY_FILTERS, query: "benavidez" }, context)).toBe(false);
    expect(matchesFilters(quinta("los-quaras"), { ...EMPTY_FILTERS, minBathrooms: 2 }, context)).toBe(false);
  });
});

describe("budget", () => {
  it("keeps the deposit out of the totals and books on the rent only", () => {
    const result = computeBudget({
      guests: 6, nights: 3, rent: 1_900_000, cleaning: 40_000, food: 300_000, drinks: 0, transport: 0, other: 0,
      bookingShare: 0.5, deposit: 510_000,
    });
    expect(result.groupTotal).toBe(2_240_000);
    expect(result.perPerson).toBe(373_333);
    expect(result.perPersonPerNight).toBe(124_444);
    expect(result.toBook).toBe(950_000);
    expect(result.remaining).toBe(1_290_000);
    expect(result.deposit).toBe(510_000);
  });

  it("ignores negative or empty amounts", () => {
    const result = computeBudget({
      guests: 0, nights: 3, rent: -5, cleaning: Number.NaN, food: 0, drinks: 0, transport: 0, other: 0,
      bookingShare: 0, deposit: 0,
    });
    expect(result.groupTotal).toBe(0);
    expect(result.perPerson).toBe(0);
  });
});

describe("votes", () => {
  it("allows two favorites per person and replaces the oldest", () => {
    let state = toggleFavorite(EMPTY_VOTES, "ana", "a");
    state = toggleFavorite(state, "ana", "b");
    state = toggleFavorite(state, "ana", "c");
    expect(state.favorites.ana).toEqual(["b", "c"]);
    expect(toggleFavorite(state, "ana", "b").favorites.ana).toEqual(["c"]);
  });

  it("discarding withdraws the vote", () => {
    const voted = toggleFavorite(EMPTY_VOTES, "ana", "a");
    const discarded = toggleDiscard(voted, "ana", "a");
    expect(discarded.favorites.ana).toEqual([]);
    expect(discarded.discarded.ana).toEqual(["a"]);
  });

  it("ranks by votes of present people and counts who voted", () => {
    let state = toggleFavorite(EMPTY_VOTES, "ana", "a");
    state = toggleFavorite(state, "beto", "a");
    state = toggleFavorite(state, "beto", "b");
    state = toggleFavorite(state, "gone", "b");
    expect(ranking(state, ["ana", "beto"])).toEqual([
      { quintaId: "a", voters: ["ana", "beto"] },
      { quintaId: "b", voters: ["beto"] },
    ]);
    expect(countVoters(state, ["ana", "beto", "caro"])).toBe(2);
  });

  it("stores trimmed comments and rejects empty ones", () => {
    const state = addComment(EMPTY_VOTES, { quintaId: "a", authorId: "ana", text: "  linda  ", at: "t" });
    expect(state.comments[0]?.text).toBe("linda");
    expect(addComment(EMPTY_VOTES, { quintaId: "a", authorId: "ana", text: "   ", at: "t" })).toBe(EMPTY_VOTES);
    expect(isVotesState(state)).toBe(true);
    expect(isVotesState({ favorites: 1 })).toBe(false);
  });
});

describe("compare", () => {
  it("keeps up to four quintas", () => {
    const four = ["a", "b", "c", "d"].reduce<string[]>((list, id) => toggleCompare(list, id), []);
    expect(toggleCompare(four, "e")).toEqual(["b", "c", "d", "e"]);
    expect(toggleCompare(four, "a")).toEqual(["b", "c", "d"]);
  });
});
