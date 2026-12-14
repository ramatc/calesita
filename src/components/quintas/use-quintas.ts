"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import { QUINTAS, TRIP, type Quinta } from "@/content/quintas";
import { useParticipants } from "@/hooks/use-participants";
import { usePersistentStore } from "@/hooks/use-persistent-store";
import type { Participant } from "@/lib/participants";
import { perNightArs, perPersonArs, stayTotalArs } from "@/lib/quintas/pricing";
import { scoreQuinta, type ScoreResult } from "@/lib/quintas/score";
import { settingsStore, type TripSettings } from "@/lib/quintas/settings";
import { votersByQuinta, votesStore, type VotesState } from "@/lib/quintas/votes";

export type QuintaRow = {
  quinta: Quinta;
  total: number | null;
  perPerson: number | null;
  perNight: number | null;
  score: ScoreResult;
  voters: Participant[];
};

const subscribeNothing = () => () => {};

/** True after hydration, so stored choices never flash over server markup. */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribeNothing, () => true, () => false);
}

export function useQuintas() {
  const settings = usePersistentStore(settingsStore);
  const votes = usePersistentStore(votesStore);
  const { participants } = useParticipants();
  const hydrated = useHydrated();

  const presentIds = useMemo(() => participants.map((participant) => participant.id), [participants]);

  const rows = useMemo<QuintaRow[]>(() => {
    const context = { guests: settings.guests, usdRate: settings.usdRate };
    const voters = votersByQuinta(votes, presentIds);
    const byId = new Map(participants.map((participant) => [participant.id, participant]));
    return QUINTAS.map((quinta) => ({
      quinta,
      total: stayTotalArs(quinta, settings.usdRate),
      perPerson: perPersonArs(quinta, context),
      perNight: perNightArs(quinta, { usdRate: settings.usdRate, nights: TRIP.nights }),
      score: scoreQuinta(quinta, QUINTAS, settings.weights, context),
      voters: (voters.get(quinta.id) ?? []).flatMap((id) => byId.get(id) ?? []),
    }));
  }, [settings.guests, settings.usdRate, settings.weights, votes, presentIds, participants]);

  const updateSettings = useCallback((patch: Partial<TripSettings>) => {
    settingsStore.set({ ...settingsStore.get(), ...patch });
  }, []);

  const updateVotes = useCallback((change: (state: VotesState) => VotesState) => {
    votesStore.set(change(votesStore.get()));
  }, []);

  const voter = participants.find((participant) => participant.id === settings.voterId) ?? null;

  return { settings, votes, participants, presentIds, rows, voter, hydrated, updateSettings, updateVotes };
}

export type QuintasState = ReturnType<typeof useQuintas>;
