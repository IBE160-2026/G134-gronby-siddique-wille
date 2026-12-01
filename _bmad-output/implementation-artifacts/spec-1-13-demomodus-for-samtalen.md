---
title: 'Story 1.13: Demomodus for samtalen'
type: 'feature'
created: '2026-11-29'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '78b1fb4cc83e2aaa10c611e7ebc0fbc928a0f962'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `DemoModell` og `modus: "demo"` finnes, men det finnes ingen demodata, ingen måte å spille av studentens svar uten å skrive, og ingen markering av demomodus (FR-9 delvis, AD-10, AD-11).

**Approach:** Lagre Mias samtale som modellsvar i `fixtures/testsett-a/demo/samtale.json` (liste, indeks = antall `svar` i loggen) og studentsvarene i `manus.json`. `GET /api/demo/manus` leverer manuset. I demo viser Samtale «Neste» i stedet for chatinput, og et ikke-lukkbart banner vises over skallet.

## Boundaries & Constraints

**Always:**
- `samtale.json` har 13 elementer (indeks 0–12). Element `k` stiller spørsmålet i `student.json` med ID `S{k+1}`, og endringene bruker `svar` `S{k}` som kilde. Dermed stemmer svar-ID-ene i loggen med `student.json`, og erfaringene blir E1–E3 med tekstene derfra.
- Manuset er `{ svar: [...] }` med `S1`–`S12` (ordrett fra `student.json`; `S13` «Ferdig» er Ferdig-knappen). Neste manussvar = `svar[antall svar i loggen]`, ingen egen indeks (AD-10).
- Hver erfaring får nøyaktig tre oppfølgingsspørsmål (`gjelder`), og spørsmål etter E3 har `gjelder: null`, så `begrensOppfolging` aldri bytter ut demospørsmål.
- `GET /api/demo/manus`: `runtime = "nodejs"`, `dynamic = "force-dynamic"`, `no-store`, validert mot `DemoManusSvar`; manglende/ugyldig fil → `ugyldig_svar`. Logger aldri tekst.
- Banner: «Demomodus – eksempelsvar, ingen API-nøkkel», ingen lukkeknapp, vises når `okt.modus === "demo"`, over skallet på alle flater etter Start.
- Klienten importerer aldri `server`; skjemaer fra `@/kjerne/skjema`.

**Never:**
- Ingen låsing av annonsen til testannonse A (story 2.4), ingen demodata for `krav`/`bevis` (Epic 2–3), ingen «Gå videre»-endring (finnes via `kanGaVidere`; Epic 5.1 finpusser).
- Ingen endring av `DemoModell`, `skjema.ts` eller reduceren. Ingen kall til Anthropic i demo.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Åpning | demo, tom logg | `samtale.json[0]`, `gjelder: null` | N/A |
| Neste | demo, `k` svar i loggen | manussvar `k` sendes; `samtale.json[k]` flettes inn | N/A |
| Fullt manus | 12 svar sendt | «Neste» skjules; spørsmål S13 står | N/A |
| Manus feiler | `manus.json` mangler/ugyldig | 502 `ugyldig_svar`; toast «Noe gikk galt. Prøv igjen.» | «Prøv igjen» henter på nytt |
| Hele flyten | 12 «Neste» gjennom ruten | E1–E3 fanget, ingen spørsmål byttet ut | N/A |

</frozen-after-approval>

## Code Map

- `src/server/modell/demo.ts` -- `DemoModell` leser `samtale.json[antallSvar]`; får `lesDemoManus(mappe)`. Resten uendret.
- `src/server/status.ts` -- `demoMappe()` gjenbrukes.
- `src/app/api/status/route.ts` -- mønster for ny rute `src/app/api/demo/manus/route.ts`.
- `src/kjerne/skjema.ts` -- `DemoManusSvar` finnes. `src/kjerne/endringer.ts` -- `brukEndringer`, `begrensOppfolging`.
- `src/klient/samtale/samtaleflate.tsx` -- `kjor`/`send`; Chatinput byttes med «Neste» i demo. `api.ts` -- `lagForesporsel`, mønster for fetch.
- `src/klient/skall/flytskall.tsx` -- plassering av banner. `fixtures/testsett-a/student.json` -- kilden til alle tekster.

## Tasks & Acceptance

**Execution:**
- [x] `fixtures/testsett-a/demo/samtale.json`, `manus.json` -- generert fra `student.json` slik matrisen sier
- [x] `src/server/modell/demo.ts`, `src/app/api/demo/manus/route.ts` -- `lesDemoManus()` og GET-rute
- [x] `src/klient/samtale/demo.ts` -- `hentManus()` og `nesteManussvar(manus, logg)`
- [x] `src/klient/samtale/samtaleflate.tsx` -- «Neste» i demo, med toast ved feil
- [x] `src/klient/skall/demobanner.tsx`, `flytskall.tsx` -- banner
- [x] `tests/` -- fixtures mot `student.json` og hele flyten gjennom ruten og reduceren; manusrute; `nesteManussvar`/`hentManus`

**Acceptance Criteria:**
- Given `modus: "demo"`, when `/api/samtale` kalles, then svaret er `samtale.json[antall svar]` uten Anthropic-kall.
- Given demomodus, when en flate vises, then banneret står øverst og kan ikke lukkes.
- Given demo på Samtale, when jeg trykker «Neste», then neste manussvar sendes uten at jeg skriver.

## Implementation Notes

- Implementert direkte (ingen subagent). `manus.json` er ny fil ved siden av `samtale.json`; `DemoModell` leser den ikke, bare `GET /api/demo/manus` via `lesDemoManus()`.
- Manuset hentes ved første «Neste» og beholdes i komponenttilstand. «Neste» skjules når manuset er spilt av; da tar «Gå videre til oppsummering» (3 fangede) og «Ferdig» over. Overgangsteksten på selve «Neste»-knappen (Epic 5.1) er ikke gjort.
- Erfaringene får E1–E3 fordi reduceren tildeler `E`-ID-er i rekkefølge i en tom demoøkt; `samtale.json` bruker derfor `E1`–`E3` direkte etter `{ ny }`-opprettelsen.
- Epic-kontekstfilen ble ikke kompilert på nytt: bare mtime på UX-dokumentene var nyere (git pull), innholdet var allerede reflektert.
- Annonselåsing til testannonse A hører til story 2.4 og er ikke gjort.

## Spec Change Log

## Review Triage Log

Lag: Blind Hunter (BH, 11 funn), Edge Case Hunter (EC, 15), Verification Gap (VG, 2 + 2 andre), Acceptance Auditor (AA, 3). Ingen intent_gap eller bad_spec.

| Funn | Verdikt | Rute | Bevis |
|---|---|---|---|
| BH1/VG1 `neste()` i `Samtaleflate` har ingen test | medium | patch | Ingen test importerer flaten (Vitest uten DOM). Kjernen er flyttet til `hentNesteDemosvar()` i `demo.ts` og testet (manus hentes én gang, feil gir `ok: false`, ferdig manus gir `tekst: null`). |
| EC1/EC2 `neste()` og «Prøv igjen» leser `okt` fra utdatert closure | low | patch | Svaret bygges nå fra `oktRef.current` etter henting, og toasten kaller `nesteRef.current`. |
| BH3/EC3 Første manushenting hadde ikke `signal` | low | patch | `neste()` lager en `AbortController` og lagrer den i `kontroller`, så unmount avbryter. |
| EC4 Manus gikk tapt hvis flaten unmountet midt i hentingen | low | patch | `setManus` kjøres etter henting, før svaret sendes (reduceren/unmount-sjekken uendret). |
| BH4 Feiltekst duplisert | low | patch | `FEIL_TEKST` brukes av begge toastene. |
| EC8 manus kan bli like langt som `samtale.json` uten at noe fanger det | low | patch | Ny fixturetest: `manus.length < samtale.length`. |
| VG2 Banner-testen sjekket bare til første `</div>` | low | patch | Testen sjekker nå alt foran `<header` for `<button`/`<a`. |
| AA3/BH10/EC15 Spec `in-review` mens sprint-status sto `in-progress` | low | patch | Sprint-status satt til `review`, så `done` ved avslutning. |
| EC6 Fokus går tapt når «Neste» fjernes etter siste svar | low | defer | Reell, men story 5.1 gjør «Neste» om til «Gå videre til oppsummering» og løser fokus der. |
| AA1/AA2/EC5 «Neste» vises igjen etter remount til manuset er hentet | low | false | Ett trykk henter manuset, setter `manus` og skjuler knappen; ingenting sendes. Rettelsen krever eget hentekall ved mount. |
| EC7 «Neste» deaktivert uten forklaring ved full logg | low | false | `loggFull` har egen forklaringstekst; før første spørsmål låses også `Chatinput` uten tekst. |
| BH6/EC9 `GET /api/demo/manus` bare kaster `ModellFeil` | false | false | `lesDemoManus` kaster bare `ModellFeil`: `lesJson` fanger alle I/O- og parsefeil, og `demoMappe()` er ren. |
| BH5/EC10 Ruten er åpen i ekte modus | low | false | Appen kjøres bare lokalt (`127.0.0.1`), og filen er fiktive testdata uten persondata. |
| BH7 Banner sier «ingen API-nøkkel» selv med nøkkel; `role="note"` uten navn | low | false | Teksten er fastsatt av AC og UX (UX-DR17). Teksten selv navngir notisen. |
| BH8 «henne»/«hun» i fixturen | low | false | Tekstene er ordrett fra `student.json` (Mia er fiktiv og fast). |
| BH11 Fixturetester sjekker ikke tre oppfølginger per erfaring | low | false | Flyttesten sjekker at alle 13 spørsmål står i loggen i rekkefølge; et utbyttet spørsmål (`OVERGANGSSPORSMAL`) ville feilet. |
| BH2 `pagaar`-hull mellom manus og `kjor` | false | false | Alt etter `await` kjører synkront til `kjor` setter `pagaar`; ingen ledig tid. |
| EC11 `hentManus` svelger `AbortError` | low | false | Kalleren sjekker `borte.current` og viser ingen toast etter unmount. |
| EC12 Tomme manussvar | low | false | Manuset er et fast fixture som testen sammenligner med `student.json`. |
| EC13 Banner kan gi ekstra scrolling | false | false | `main` har `min-h-0 flex-1`; bannerets innhold har fast minimumshøyde. |
| EC14 Fixturetesten kan kalle ekte modell | false | false | `modus: "demo"` velger `DemoModell`; ingen miljøvariabel inngår. |

### Review Findings

- [x] [Review][Patch] Test for kjernen i «Neste» (`hentNesteDemosvar`) [src/klient/samtale/demo.ts]
- [x] [Review][Patch] `neste()` bruker siste økt, avbrytbar henting og felles feiltekst [src/klient/samtale/samtaleflate.tsx]
- [x] [Review][Patch] Manus kortere enn `samtale.json`, strengere bannertest, sprint-status `review` [tests/]
- [x] [Review][Defer] Fokus går tapt når «Neste» fjernes etter siste svar [src/klient/samtale/samtaleflate.tsx] — deferred: story 5.1 gjør «Neste» om til «Gå videre til oppsummering»

## Verification

**Commands:**
- `npm test` -- expected: alle tester grønne
- `npm run lint` og `npx tsc --noEmit` -- expected: ingen feil
