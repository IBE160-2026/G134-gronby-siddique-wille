# Story 3.6 og 3.7: bevis-demo og tester

## 2026-11-30 kl. 15:35 — Rikke V. Gronby

### Oppgave
Implementere Story 3.6 (demomodus for bevistabell med K5-fellen) og 3.7 (kjernetester for bevis mot fasit.json) på ny gren `story-3-6-3-7-bevis-demo-og-tester` fra `story-2-4-2-5-krav-demo-og-tester`. Per story: implementere, kjøre bmad-code-review, bruke alle patchene, sette til done og committe. Pushe, ikke lage PR.

### Plan
- `bmad-build` oneshot per story (specs i `_bmad-output/implementation-artifacts/spec-3-6-…` og `spec-3-7-…`), uten kodeendring i `src/` siden `DemoModell` og `/api/bevis` allerede støtter demo.
- Review med fire lag (Blind Hunter, Edge Case Hunter, Verification Gap, Acceptance Auditor); patcher brukt, avviste funn begrunnet i Review Triage Log i hver spec.

### Resultat
- **3.6** (5c542d3): `fixtures/testsett-a/demo/bevis.json` med ordrette sitater for K1–K3, forslag for alle fem krav og ett falskt sitat som eneste K5-bevis (E3/S8; avvises av `verifiserSitat`). Tester i `tests/fixtures/demo-bevis.test.ts` og hjelpere i `tests/fixtures/testsett-a.ts`. Review-patcher: eksakte svar-ID-er per krav i ruttesten, `kilder`-sjekk, normalisert K5-sjekk, K5-felle mot fasiten.
- **3.7** (504223d): `tests/kjerne/bevisfasit.test.ts` kjører `/api/bevis` i demo (med og uten nøkkel, `fetch` kaster) og sjekker SM-5, SM-6, SM-C1 og ordrette sitater. `tests/kjerne/fasit.ts` fikk bevisfelt, validering og `sammenlignBevisMedFasit` (med egne tester). Review-patcher: uventede/doble rader, strengere `lesFasit`, ingen dobbeltmelding for hull.
- Sprint-status: 3-6 og 3-7 `done`. Full suite 661 grønne, eslint og tsc rene. Grenen pushet til origin, ingen PR.

### Åpne punkter
- K5 som hull i selve UI-et (3.3/3.5) er ikke verifisert, bare i API og kjernetester.
- `STANDARD_REFLEKSJON`-fallback (3.5) er ikke testet av demosvaret.
- 3.2 står fortsatt som `review` i sprint-status.
- `eslint-grenser.test.ts` fikk tidsavbrudd under full kjøring (eksisterende punkt).

## 2026-12-01 kl. 17:31 — Rikke V. Gronby

### Oppgave
Hente siste main inn i story-3-6-3-7-bevis-demo-og-tester, løse konflikten i sprint-status.yaml (3-6 og 3-7 = done, resten følger main), kjøre testene og pushe.

### Plan
- `git merge origin/main`, løs konflikten i sprint-status.yaml ved å ta main sin side og sette 3-6/3-7 til done.
- Kjør `npm test`, push.

### Resultat
- Merge-commit f395f20 pushet til origin/story-3-6-3-7-bevis-demo-og-tester.
- sprint-status.yaml: `last_updated` fra main; 3-3/3-4/3-5/3-8 = review (fra main); 3-6 og 3-7 = done.
- Tester: 753/753 grønne. Første kjøring hadde én timeout (5 s) i tests/oppsett/eslint-grenser.test.ts; filen alene og full kjøring på nytt besto.

### Åpne punkter
- tests/oppsett/eslint-grenser.test.ts kan være ustabil: første ESLint-test tidsavbrøt på 5 s ved kald start under full parallell kjøring. Vurder høyere testTimeout for den filen.
