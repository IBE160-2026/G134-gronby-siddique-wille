---
title: 'Responsivt oppsett for hovedflatene'
type: 'feature'
created: '2026-12-01'
status: 'in-review'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Samtale-flaten har alltid to kolonner (chat + 360px sidepanel), så den knekker på nettbrett og mobil. Skallet og flatene har faste sidemarger på 24–32px.

**Approach:** Bare layout og CSS (UX-DR20, DESIGN.md `chat-max` 720px og `side-panel` 360px). `lg` ≥1024px: chat og sidepanel side om side. `md` 768–1023px: sidepanelet blir en sammenleggbar stripe over chatten («2 av 3 · Vis erfaringer»). Under 768px: én kolonne, erfaringene åpnes i en `Sheet` nedenfra, bevistabellen stables. Ingen endring i øktlogikk, reducer, API eller kjerne.

</frozen-after-approval>

## Implementation Notes

- Ny `src/klient/samtale/erfaringsstripe.tsx`: `Collapsible` fra `md`, `Sheet` (bunn) under `md`, skjult fra `lg`. Leser bare økten.
- `samtaleflate.tsx`: `flex-col lg:flex-row`; `<aside>` er `hidden lg:block`. `sidepanel.tsx` tar `className`.
- Marger redusert under `md` i skall, demobanner, Krav, Bevistabell og Oppsummering. `Bevissitat` får `break-words`. Bevistabellen er allerede en stablet liste.
- Ingen endring i reducer, kjerne eller API. Lint, tsc, 753 tester og build er grønne.

## Verification

**Commands:**
- `npm run lint` -- expected: ingen feil
- `npx tsc --noEmit` -- expected: ingen feil
- `npm test` -- expected: alle tester grønne
