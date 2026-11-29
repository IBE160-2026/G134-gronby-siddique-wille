---
title: 'Story 2.4: Demomodus for kravuttrekk'
type: 'feature'
created: '2026-11-29'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '17d6604'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `POST /api/krav` virker bare med ekte modell. Uten API-nøkkel kan sensor ikke prøve kravuttrekket, og i demomodus kan studenten skrive en annen annonse enn den lagrede demodata hører til (FR-9, AD-10, AD-11).

**Approach:** Legg det lagrede kravsvaret i `fixtures/testsett-a/demo/krav.json` (`DemoModell` leser det allerede). På Annonse i demomodus er annonsefeltet forhåndsutfylt og låst til `fixtures/testsett-a/annonse-a.md`, som den serverrendrede siden leser og sender til klienten.

## Boundaries & Constraints

**Always:**
- `krav.json` har formen `KravModellSvar` og inneholder de fem kravene fra annonse A ordrett, i annonsens rekkefølge, uten linjer fra `ikke_krav`.
- I demomodus er `Textarea` skrivebeskyttet (`readOnly`), viser teksten fra `annonse-a.md`, og «Finn krav» er aktiv. Hjelpeteksten sier at annonsen er låst til testannonse A. I `modus: "ekte"` er feltet uendret.
- «Finn krav» i demo lagrer `annonse-a.md` i økten (`settAnnonse`) og kaller `/api/krav` med `modus: "demo"`. Modellen kalles ikke og ingen nøkkel trengs.
- Valget av annonsetekst (demo → fixturen, ellers utkastet) ligger i en ren funksjon som kan testes uten DOM.

**Never:**
- Ingen håndheving av annonsen i ruten (ruten godtar enhver annonse i demo, jf. 2.2). Ingen endring av `DemoModell`, skjemaene eller reduceren. Ingen kjernetester mot fasiten (2.5), ingen feilvisning (2.6), ingen endring av Krav-flaten (2.3).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Demo, Annonse | `okt.modus = "demo"` | Feltet viser annonse A, er skrivebeskyttet, «Finn krav» aktiv | N/A |
| Demo, Finn krav | trykk | `okt.annonse` = annonse A; 200 med fem krav fra `krav.json`; ingen Anthropic-kall | N/A |
| Ekte modus | `okt.modus = "ekte"` | Feltet redigerbart som før | N/A |
| Mangler `krav.json` | demo | `ugyldig_svar` (som før) | N/A |
| Mangler `annonse-a.md` | siden rendres | Siden feiler høyt (feilkonfigurasjon) | N/A |

</frozen-after-approval>

## Code Map

- `fixtures/testsett-a/demo/krav.json` -- ny. `demoMappe()` i `src/server/status.ts` peker hit; `harDemodata` blir sann.
- `src/server/modell/demo.ts` -- leser `krav.json` og validerer mot `MODELLSKJEMA.krav`. Endres ikke.
- `src/server/demoannonse.ts` -- ny, `server-only`: `lesDemoAnnonse()` leser `fixtures/testsett-a/annonse-a.md` fra `process.cwd()`.
- `src/app/(flyt)/annonse/page.tsx` -- blir async og sender `demoAnnonse` til `Annonsesteg`.
- `src/klient/annonse/annonsesteg.tsx`, `annonseflate.tsx`, `tekster.ts`, `kravuttrekk.ts` -- `Annonseflate` får `last`; `valgtAnnonse(modus, utkast, demoAnnonse)` i `kravuttrekk.ts`.
- `tests/server/modell/demo.test.ts`, `tests/klient/annonse/*` -- testmønstre.

## Tasks & Acceptance

**Execution:**
- [x] `fixtures/testsett-a/demo/krav.json` -- de fem kravene ordrett fra annonsen.
- [x] `src/server/demoannonse.ts` + `src/app/(flyt)/annonse/page.tsx` -- les fixturen på serveren og send den som prop.
- [x] `src/klient/annonse/{kravuttrekk,annonsesteg,annonseflate,tekster}.ts(x)` -- `valgtAnnonse`, `last`-visning og hjelpetekst.
- [x] Tester: ekte `DemoModell` mot `fixtures/` gir fem krav; rutetest i demo uten nøkkel; `valgtAnnonse`; `Annonseflate` låst vs. ikke låst; `lesDemoAnnonse` gir innhold som består `annonsetilstand`.

**Acceptance Criteria:**
- Given `modus: "demo"`, when jeg kommer til Annonse, then feltet er låst til teksten i `annonse-a.md`.
- Given demomodus og annonse A, when jeg trykker «Finn krav», then `DemoModell` returnerer kravsvaret fra `fixtures/testsett-a/demo/krav.json` uten å kalle Anthropic.

## Review Findings

Kodegjennomgang med bmad-code-review (2026-11-29), fire lag: Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor. 0 `decision-needed`, 3 `patch`, 1 `defer`, resten avvist.

- [x] [Review][Patch] `Annonsesteg`-koblingen (initial tekst, `valgtAnnonse`, `last`) var ikke testet [tests/klient/annonse/annonsesteg.test.tsx]
- [x] [Review][Patch] Visningen frøs i `useState`; den avledes nå fra `okt.modus` (`verdi = demo ? demoAnnonse : utkast`) [src/klient/annonse/annonsesteg.tsx]
- [x] [Review][Patch] Den ordrette sjekken av `krav.json` mot annonsen feilet ved CRLF [tests/app/api/krav-demo.test.ts]
- [x] [Review][Defer] Fixtures i utrullet bygg (`outputFileTracingIncludes`, cwd) er ikke verifisert — deferred: appen kjøres lokalt (PRD §5).

**Rejected:**
- Siden leser `annonse-a.md` også i ekte modus og feiler uten filen — low: å feile høyt ved feilkonfigurasjon er riktig, som i 2.2.
- Modus som endres etter montering (EC3/EC4) — false: «Ny økt» nullstiller og monterer på nytt; visningen avledes nå uansett.
- Demoannonsen utenfor lengdegrensene gir deaktivert knapp, `aria-invalid` i låst modus — false: testen sikrer at fixturen består `annonsetilstand`.
- `process.cwd()`-avhengige tester og tautologiske tester (BH) — low: prosjektkonvensjon.
- `force-dynamic` på siden — false: `cacheComponents` er av (`next.config.ts`).
- Acceptance Auditor: ingen brudd på AC, Always/Never eller matrisen.

## Verification

**Commands:**
- `npx vitest run` -- expected: alle tester grønne
- `npx eslint .` -- expected: ingen feil
- `npx next typegen && npx tsc --noEmit` -- expected: ingen feil
