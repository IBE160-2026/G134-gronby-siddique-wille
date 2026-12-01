---
title: 'Story 2.5: Kjernetester for kravuttrekk mot testsett A'
type: 'feature'
created: '2026-11-29'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '911720e'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Ingen test sjekker at kravuttrekket gir riktig resultat for testannonse A. SM-4 kan ikke verifiseres uten API-nøkkel (NFR4).

**Approach:** Kjernetester i `tests/kjerne/` kjører det lagrede demosvaret (`DemoModell` mot `fixtures/testsett-a/demo/`) gjennom `rensKrav`, og sjekker det mot `fixtures/testsett-a/fasit.json`. Matchingen mot fasiten og lesing av fasiten ligger i en delt testhjelper som Epic 3 og 5 kan bruke.

## Boundaries & Constraints

**Always:**
- Et uttrukket krav matcher et fasitkrav når alle `nokkelord` står i kravteksten (store/små bokstaver og mellomrom normalisert).
- Alle fem K1–K5 må matches av nøyaktig ett uttrukket krav hver, hvert uttrukket krav må matche nøyaktig ett fasitkrav, og antallet er `antall_krav`.
- Ingen linje fra `ikke_krav` (normalisert) er et uttrukket krav, og ingen linje fra `ikke_krav` matcher et fasitkrav (matcheren er ikke for løs).
- Fasiten brukes som den er; testene endrer den ikke. Testene trenger ingen API-nøkkel og ikke nettverk, selv om `ANTHROPIC_API_KEY` er satt i miljøet.

**Never:**
- Ingen tester mot ekte modell (`tests/eval/`, Epic 5), ingen bevistabell-tester (Epic 3), ingen endring av produksjonskode, fasit eller demosvar.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Riktig uttrekk | demosvaret | K1–K5 matches én til én | N/A |
| Støylinje | `ikke_krav`-linje som krav | testen/matcheren avviser | N/A |
| Manglende krav | liste uten K4 | matcheren melder K4 som manglende | N/A |
| Ekstra krav | liste med en `ikke_krav`-linje | meldes som overskudd | N/A |

</frozen-after-approval>

## Code Map

- `tests/kjerne/fasit.ts` -- ny hjelper: `lesFasit()`, `normalisert()`, `matcherKrav()`, `sammenlignMedFasit()`.
- `tests/kjerne/kravfasit.test.ts` -- ny: demosvar mot fasit, matcherens egne tester med syntetiske lister.
- `src/server/modell/demo.ts`, `src/kjerne/krav.ts`, `fixtures/testsett-a/` -- gjenbrukes uendret.
- `tests/app/api/krav-demo.test.ts` -- mønster for `server-only`-mock og nøkkelfri kjøring.

## Tasks & Acceptance

- [x] `tests/kjerne/fasit.ts` -- delt hjelper.
- [x] `tests/kjerne/kravfasit.test.ts` -- testene etter matrisen, pluss nøkkelfri kjøring med `ANTHROPIC_API_KEY` satt til en verdi og `fetch` som avviser.

**Acceptance Criteria:**
- Given `tests/kjerne/` og `fasit.json`, when suiten kjøres mot det lagrede demosvaret, then K1–K5 matcher via `nokkelord` og ingen `ikke_krav`-linje er et krav.
- Given suiten, when den kjøres med `npm test`, then den krever ikke `ANTHROPIC_API_KEY`.

## Review Findings

Kodegjennomgang med bmad-code-review (2026-11-29), fire lag. 0 `decision-needed`, 5 `patch`, resten avvist.

- [x] [Review][Patch] Hovedtesten gjenskapte rutens pipeline; den kjører nå den ekte `POST /api/krav` i demomodus og validerer med `KravSvar` [tests/kjerne/kravfasit.test.ts]
- [x] [Review][Patch] Tomt `nokkelord` matcher alt; `lesFasit` avviser tomme nøkkelord og ugyldig form [tests/kjerne/fasit.ts]
- [x] [Review][Patch] Delstrengmatch midt i ord; nøkkelord må nå starte et ord [tests/kjerne/fasit.ts]
- [x] [Review][Patch] Rekkefølgetesten var ikke i spec-en og kunne krasje; fjernet. `ikke_krav`-sjekken ser nå også etter delstrenger, og tvetydig/dobbelt/tom liste asserter hele resultatet [tests/kjerne/kravfasit.test.ts]
- [x] [Review][Patch] «Uten nøkkel» var ikke testet; suiten kjøres både uten og med `ANTHROPIC_API_KEY` [tests/kjerne/kravfasit.test.ts]

**Rejected:**
- Testen sjekker bare at demosvar og fasit stemmer overens, ikke uttrekkskvalitet (BH) — false: det er AC-en; kvalitet mot ekte modell hører til Epic 5 (`tests/eval/`).
- Fasiten leses fra `process.cwd()` (EC, BH) — low: prosjektkonvensjon.
- Duplikate ID-er i fasiten, ytterligere nettverksstubber (undici/node:net), ubrukt `status`-felt — low/false: fasiten er fast, og `DemoModell` leser bare filer.
- Acceptance Auditor: ingen brudd på AC, Always/Never eller matrisen.

## Verification

**Commands:**
- `npx vitest run`, `npx eslint .`, `npx tsc --noEmit` -- ingen feil
