---
title: 'Responsivt oppsett for hovedflatene'
type: 'feature'
created: '2026-12-01'
status: 'done'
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

## Review Triage Log

- medium (patch) -- Sheet blir stående åpen når skjermen vokser forbi `md` (alle fire lag): portalen skjules ikke av `md:hidden` på utløseren. Rettet: kontrollert `open` + `matchMedia`-lytter som lukker.
- medium (patch) -- Ingen test for `Erfaringsstripe`/`stripetekst` (verification-gap, edge-case): sidepanelet er skjult under `lg`, så stripen er eneste vei til erfaringene. Rettet: `tests/klient/samtale/erfaringsstripe.test.tsx`.
- false -- Duplikate id-er/landemerker fra flere `Sidepanel`: `Erfaringskort`/`RHRBrikke` har ingen id-er, og `<aside>` er `display:none` under `lg`.
- false -- `overflow-visible` mot `overflow-y-auto`: tailwind-merge lar `overflow` overstyre `overflow-y`.
- false -- Sheet-scroll uten definitiv høyde: `Sidepanel` er flex-barn med `min-h-0` og krymper og ruller.
- false -- `break-words` utdatert: samme klasse brukes allerede i `chatboble.tsx` og `kravradhull.tsx`, og lint/build er grønne.
- false -- Lint/Prettier-brudd: `npm run lint` er grønn.
- false -- Bevistabell stables ikke: radene er en `ul` med kort i én kolonne ved alle bredder.
- false -- «0 av 3 · Vis erfaringer» er feil: AC bruker samme form («2 av 3»), og 0 er gyldig verdi.
- low (avvist) -- Stripeteksten skifter ikke til «Skjul» ved åpen tilstand: `aria-expanded` settes av Base UI, og fiks gir ny tekst/logikk.
- low (avvist) -- Ensartet `px`, rekkefølge i klasser i `demobanner`, nestet scrollregion med tastaturtilgang, tekst delt med `fremdriftTekst`: kosmetisk eller utenfor omfang, fiks gir mer enn en enkel retting.
- low (avvist) -- Header ved 320px, 44px-mål, mobiltastatur, ingen visuell kontroll: v1 «fungerer, ikke optimalisert» (UX-DR20).
- false -- Spec mangler AC / sprint-status satt til review før review: workflowen setter `review` før gjennomgang, og spec-en er låst.

## Verification

**Commands:**
- `npm run lint` -- expected: ingen feil
- `npx tsc --noEmit` -- expected: ingen feil
- `npm test` -- expected: alle tester grønne
