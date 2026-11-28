import { describe, expect, it } from "vitest";

import { LOCATIONS, RULES } from "@/content/el-espia";
import {
  createSession,
  didGroupWin,
  getCardFor,
  getSpyCount,
  isSession,
  PLACES_PER_GAME,
  reduceSession,
  type Action,
  type Session,
} from "@/games/el-espia/logic";
import { createPlayers } from "@/games/players";

function started(count = 4) {
  return reduceSession(createSession(), {
    type: "start",
    players: createPlayers(count),
    minutes: 8,
    showRoles: true,
  });
}

function game(session: Session) {
  if (!session.game) throw new Error("expected a game");
  return session.game;
}

const run = (session: Session, ...actions: Action[]) => actions.reduce(reduceSession, session);

function questions(count = 4, now = 1000) {
  let session = started(count);
  for (let index = 0; index < count; index += 1) {
    session = run(session, { type: "reveal" }, { type: "hide" }, { type: "pass", now });
  }
  return session;
}

function innocents(session: Session) {
  const current = game(session);
  return current.players.filter((player) => !current.spyIds.includes(player.id));
}

describe("El espía content", () => {
  it("has 30 places with 6 roles each and six rules", () => {
    expect(LOCATIONS).toHaveLength(30);
    expect(LOCATIONS.every((location) => location.roles.length === 6)).toBe(true);
    expect(RULES).toHaveLength(6);
  });
});

describe("El espía", () => {
  it("deals one spy, two from 9 players, and a list of 20 places with the real one", () => {
    expect(getSpyCount(8)).toBe(1);
    expect(getSpyCount(9)).toBe(2);
    const current = game(started(9));
    expect(current.spyIds).toHaveLength(2);
    expect(current.placeIds).toHaveLength(PLACES_PER_GAME);
    expect(current.placeIds).toContain(current.locationId);
  });

  it("shows the place and a role to the group and nothing to the spy", () => {
    const session = started();
    const current = game(session);
    const other = innocents(session)[0];
    const place = LOCATIONS.find((location) => location.id === current.locationId)?.name;
    expect(getCardFor(current, current.spyIds[0])).toBeNull();
    expect(getCardFor(current, other.id)?.place).toBe(place);
    expect(getCardFor(current, other.id)?.role).not.toBe("");
  });

  it("starts the clock after the last reveal", () => {
    const current = game(questions(4, 1000));
    expect(current.phase).toBe("questions");
    expect(current.timer.deadlineMs).toBe(1000 + 8 * 60_000);
  });

  it("lets the group win by accusing the spy, and backs out when not everyone agrees", () => {
    const session = questions();
    const [accuser] = innocents(session);
    const opened = run(
      session,
      { type: "open-accuse", now: 2000 },
      { type: "choose-accuser", playerId: accuser.id },
    );
    expect(game(run(opened, { type: "cancel", now: 2000 })).phase).toBe("questions");

    const caught = run(opened, { type: "accuse", accusedId: game(session).spyIds[0] });
    expect(game(caught).outcome).toBe("caught");
    expect(didGroupWin(game(caught))).toBe(true);
  });

  it("lets each player accuse only once", () => {
    const session = questions();
    const [accuser, other] = innocents(session);
    const used = run(
      session,
      { type: "open-accuse", now: 2000 },
      { type: "choose-accuser", playerId: accuser.id },
      { type: "accuse", accusedId: other.id },
    );
    expect(game(used).accusedBy).toEqual([accuser.id]);
  });

  it("gives the win to the spy when an innocent is accused or the clock runs out", () => {
    const session = questions();
    const [accuser, other] = innocents(session);
    const wrong = run(
      session,
      { type: "open-accuse", now: 2000 },
      { type: "choose-accuser", playerId: accuser.id },
      { type: "accuse", accusedId: other.id },
    );
    expect(game(wrong).outcome).toBe("innocent-accused");
    expect(didGroupWin(game(wrong))).toBe(false);

    const late = run(session, { type: "timeout", now: 1000 + 8 * 60_000 });
    expect(game(late).outcome).toBe("timeout");
  });

  it("lets the spy win by guessing the place and lose by missing it", () => {
    const session = questions();
    const current = game(session);
    const open = run(
      session,
      { type: "open-guess", now: 2000 },
      { type: "choose-guesser", playerId: current.spyIds[0] },
    );
    expect(game(run(open, { type: "guess", placeId: current.locationId })).outcome).toBe("spy-guessed");
    const wrongPlace = current.placeIds.find((id) => id !== current.locationId) ?? "";
    const missed = game(run(open, { type: "guess", placeId: wrongPlace }));
    expect(missed.outcome).toBe("spy-missed");
    expect(didGroupWin(missed)).toBe(true);
  });

  it("does not let a non-spy pick a place", () => {
    const session = questions();
    const claimed = run(
      session,
      { type: "open-guess", now: 2000 },
      { type: "choose-guesser", playerId: innocents(session)[0].id },
      { type: "guess", placeId: game(session).locationId },
    );
    expect(game(claimed).phase).toBe("guess");
  });

  it("validates what it stores", () => {
    expect(isSession(questions())).toBe(true);
    expect(isSession({ deck: createSession().deck, game: { players: [] } })).toBe(false);
  });
});
