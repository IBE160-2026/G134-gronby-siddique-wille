# Story 5.4: manglende demodata

## 2026-12-01 kl. 17:43 — Rikke V. Gronby

### Oppgave
Bygge story 5.4 (`docs/epics.md`): når `GET /api/status` gir `harDemodata: false`, skal «Prøv demomodus» på startsiden være deaktivert med «Demodata mangler. Se README.». Grenen `story-5-4-manglende-demodata` skulle lages fra `main`, med loggcommiten fra `story-3-6-3-7-bevis-demo-og-tester` cherry-picket inn først. Så review, patcher, `done`, logg, commit og push. Ingen PR.

### Plan
- Lag grenen og cherry-pick loggcommiten (6e5e884, lå bare lokalt).
- Undersøk om atferden finnes: den ble bygget i story 1.6 (`knappetilstand`, `Startflate`, `MANGLER_DEMODATA`), med tester.
- Brukeren valgte å legge til en test som følger statussvaret gjennom `hentStartstatus` til rendret Start-side, og så kjøre hele løypa.
- Spec: [spec-5-4-manglende-demodata.md](../../_bmad-output/implementation-artifacts/spec-5-4-manglende-demodata.md).

### Resultat
- Ingen produksjonskode endret. Ny test: `tests/klient/start/manglende-demodata.test.tsx`, med `harDemodata: false/true`, feilstatus, ugyldig svar, nettverksfeil, manglende felt, 200 uten JSON, `aria-describedby`, `harNokkel: false` med `harDemodata: true` uten avkrysning, og lastetilstand.
- bmad-code-review (fire lag): én patch-gruppe (flere kantcaser i testen), brukt; ett funn utsatt til `deferred-work.md` (ingen test av `src/app/page.tsx`); resten avvist.
- Story satt til `done` i spec og i `sprint-status.yaml` (5-4).
- Tester: 763 totalt. `eslint-grenser.test.ts` feilet én gang i full kjøring og passerte alene (kjent tidsavbrudd, se punkt under).
- Loggcommiten fra 3.6/3.7 ligger på grenen som a3f58e5.

### Åpne punkter
- DOM-test av `src/app/page.tsx` (statushenting og `setStatus`) mangler; krever jsdom/testing-library. Står i `deferred-work.md`.
- `eslint-grenser.test.ts` fikk tidsavbrudd igjen i full kjøring; se eksisterende punkt om høyere `testTimeout`.
