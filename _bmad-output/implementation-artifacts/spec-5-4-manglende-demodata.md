---
status: done
---

# Spec: Story 5.4, Manglende demodata

Kilde: `docs/epics.md` (Story 5.4), UX-DR18.

## Beslutninger

- Atferden finnes allerede fra story 1.6: `knappetilstand` (`src/klient/start/startvalg.ts`) og `Startflate` (`src/klient/start/startflate.tsx`) deaktiverer «Prøv demomodus» og viser «Demodata mangler. Se README.» når `harDemodata` er `false`.
- Ingen produksjonskode endres. Storyen legger til en test som følger svaret fra `GET /api/status` gjennom `hentStartstatus` til den rendrede Start-siden, inkludert feilstatus, ugyldig svar og nettverksfeil (`UKJENT_STATUS`).

## Filer

- Test: `tests/klient/start/manglende-demodata.test.tsx`

## Tasks

- [x] Legg til `tests/klient/start/manglende-demodata.test.tsx`.

### Review Findings

- [x] [Review][Patch] Flere kantcaser i testen: manglende `harDemodata`, 200 uten JSON, `aria-describedby`, `harNokkel: false` med `harDemodata: true` uten avkrysning, og lastetilstand (`status: null`) [tests/klient/start/manglende-demodata.test.tsx]
- [x] [Review][Defer] Ingen test av `src/app/page.tsx` (henting og `setStatus`) [src/app/page.tsx:21] — deferred: krever DOM-miljø (jsdom/testing-library) som repoet ikke har; atferden fantes fra story 1.6

#### Rejected

- `aria-disabled` godtas som deaktivert: `focusableWhenDisabled` gir `aria-disabled`, og samme hjelper brukes i `startflate.test.tsx`.
- Skjør regex mot `renderToString`, duplisert tekstkonstant, README-peker, manglende logg i diffen, retry-sti, `Response.json`-avhengighet, avhengighet av `UKJENT_STATUS`-import: lav verdi, eller endrer kontrakten uten å være en feil.
- Funn som ber om endringer i spec eller `sprint-status.yaml`: avvist (spec-endringer).
