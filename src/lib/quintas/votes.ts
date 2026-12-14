import { createPersistentStore } from "@/lib/storage";

export const MAX_FAVORITES = 2;
export const MAX_COMMENT_LENGTH = 280;

export type QuintaComment = { id: string; quintaId: string; authorId: string; text: string; at: string };

/** Group decisions on this device, keyed by participant id. */
export type VotesState = {
  favorites: Record<string, string[]>;
  discarded: Record<string, string[]>;
  comments: QuintaComment[];
};

export const EMPTY_VOTES: VotesState = { favorites: {}, discarded: {}, comments: [] };

const isIdMap = (value: unknown): value is Record<string, string[]> =>
  typeof value === "object" &&
  value !== null &&
  Object.values(value).every((ids) => Array.isArray(ids) && ids.every((id) => typeof id === "string"));

function isComment(value: unknown): value is QuintaComment {
  if (typeof value !== "object" || value === null) return false;
  const comment = value as Partial<QuintaComment>;
  return ["id", "quintaId", "authorId", "text", "at"].every(
    (key) => typeof comment[key as keyof QuintaComment] === "string",
  );
}

export function isVotesState(value: unknown): value is VotesState {
  if (typeof value !== "object" || value === null) return false;
  const state = value as Partial<VotesState>;
  return isIdMap(state.favorites) && isIdMap(state.discarded) && Array.isArray(state.comments) && state.comments.every(isComment);
}

export const votesStore = createPersistentStore<VotesState>({
  key: "calesita:quintas-votes",
  version: 1,
  fallback: EMPTY_VOTES,
  validate: isVotesState,
});

/** Adds or removes a favorite. A third favorite replaces the oldest one. */
export function toggleFavorite(state: VotesState, voterId: string, quintaId: string): VotesState {
  const current = state.favorites[voterId] ?? [];
  const next = current.includes(quintaId)
    ? current.filter((id) => id !== quintaId)
    : [...current, quintaId].slice(-MAX_FAVORITES);
  const discarded = (state.discarded[voterId] ?? []).filter((id) => id !== quintaId);
  return {
    ...state,
    favorites: { ...state.favorites, [voterId]: next },
    discarded: { ...state.discarded, [voterId]: discarded },
  };
}

/** Personal discard; it also withdraws that person's vote for the quinta. */
export function toggleDiscard(state: VotesState, voterId: string, quintaId: string): VotesState {
  const current = state.discarded[voterId] ?? [];
  const discarding = !current.includes(quintaId);
  return {
    ...state,
    discarded: {
      ...state.discarded,
      [voterId]: discarding ? [...current, quintaId] : current.filter((id) => id !== quintaId),
    },
    favorites: discarding
      ? { ...state.favorites, [voterId]: (state.favorites[voterId] ?? []).filter((id) => id !== quintaId) }
      : state.favorites,
  };
}

export function addComment(state: VotesState, comment: Omit<QuintaComment, "id">): VotesState {
  const text = comment.text.trim().slice(0, MAX_COMMENT_LENGTH);
  if (!text) return state;
  const id = `${comment.at}-${state.comments.length}`;
  return { ...state, comments: [...state.comments, { ...comment, id, text }] };
}

export function removeComment(state: VotesState, commentId: string): VotesState {
  return { ...state, comments: state.comments.filter((comment) => comment.id !== commentId) };
}

/** Voter ids per quinta, only counting people who are still present. */
export function votersByQuinta(state: VotesState, presentIds: readonly string[]): Map<string, string[]> {
  const result = new Map<string, string[]>();
  for (const voterId of presentIds) {
    for (const quintaId of state.favorites[voterId] ?? []) {
      result.set(quintaId, [...(result.get(quintaId) ?? []), voterId]);
    }
  }
  return result;
}

export function countVoters(state: VotesState, presentIds: readonly string[]): number {
  return presentIds.filter((id) => (state.favorites[id] ?? []).length > 0).length;
}

/** Quinta ids by votes, ties left in data order. Empty when nobody voted. */
export function ranking(state: VotesState, presentIds: readonly string[]): { quintaId: string; voters: string[] }[] {
  return [...votersByQuinta(state, presentIds)]
    .map(([quintaId, voters]) => ({ quintaId, voters }))
    .sort((a, b) => b.voters.length - a.voters.length);
}
