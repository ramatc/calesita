# Quintas explorer

Objective: turn `/quintas` into an interactive group decision tool. Branch: main (user pushes to main). Runner: vitest (`pnpm test`).

## Specs

- S1 Header "Nuestra próxima escapada": dates, 3 nights, editable guests, available count, min and average per person, last update, exchange rate; all computed.
- S2 Featured cards: cheapest, best value, best rated, group favorite (when votes exist), with real photo, price per person, total, rating, rooms, availability, details, original link, favorite, compare.
- S3 Explore views: cards, table, comparator, map; filters (budget, availability, location, beds, baths, capacity, rating, pool, grill, quincho, AC, cancellation), sort, search, clear.
- S4 Table: sticky header and first column, sortable headers, expandable rows, best-value highlight, tooltips, nothing removed.
- S5 Comparator for 2–4 quintas with "Mostrar solo diferencias" and a horizontal per-person price chart.
- S6 Detail panel: gallery, description, price breakdown, amenities, rules, booking terms, cancellation, link, comments, votes, verification date; confirmed vs pending data.
- S7 Group voting with existing participants, up to two favorites, discards, comments, ranking with avatars, voted/missing count. Decision (user, 2026-12-14): stored on the device, no backend.
- S8 Budget calculator with editable inputs, refundable deposit separate, cleaning never counted twice, capacity warning.
- S9 Convenience score 0–100 with editable weights (30/20/20/15/10/5); missing data excluded and completeness shown.
- S10 Mobile first, accessible, no accidental horizontal overflow.

## Tasks

- T1 S1–S10 data model, pure logic (score, budget, filters, votes) with tests — inline
- T2 S1–S10 UI components and page — inline

## Log

- L1 User request (2026-12-14): full redesign brief for `/quintas` (see conversation): explore, compare, budget, vote and decide together.
- L2 Persistence decision: "En el dispositivo" — votes and comments in localStorage with existing participants.
