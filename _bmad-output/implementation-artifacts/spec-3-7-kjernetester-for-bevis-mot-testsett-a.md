---
title: 'Story 3.7: Kjernetester for bevis mot testsett A'
type: 'chore'
created: '2026-11-30'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Det finnes ingen automatiske tester som sjekker det lagrede bevissvaret mot `fasit.json`, så SM-5, SM-6 og SM-C1 kan ikke verifiseres uten API-nøkkel (NFR4).

**Approach:** Kjernetester i `tests/kjerne/` kjører ekte `POST /api/bevis` i demomodus mot `bevis.json` med Mias logg og erfaringer, og sammenligner tabellen med fasiten: K1–K3 har minst én svar-ID fra `bevis` (SM-5), K4–K5 er hull med ikke-tomt forslag (SM-6), og ingen `forbudte_bevis` er brukt (SM-C1). Samme mønster som `kravfasit.test.ts`.

</frozen-after-approval>

## Implementation Notes

- `tests/kjerne/fasit.ts`: `FasitKrav` utvidet med `bevis`, `tillatt_i_tillegg`, `forbudte_bevis`; ny `sammenlignBevisMedFasit` (manglerBevis, skulleVaertHull, utenForslag, forbudte, feilkoblinger).
- `tests/kjerne/bevisfasit.test.ts`: ruten kjøres med og uten nøkkel i miljøet, `fetch` kaster. Egne tester av sammenlikneren med endrede tabeller, slik at testene kan feile.
- Gjenbruker `tests/fixtures/testsett-a.ts` fra 3.6. Ingen kodeendring i `src/`.

## Review Triage Log

Kodegjennomgang med bmad-code-review (2026-11-30): Blind Hunter, Edge Case Hunter, Verification Gap, Acceptance Auditor.

- patch (medium): sammenlikneren ignorerte rader med ukjent `kravId` og doble rader. Ny `uventedeRader`, og dobbelte svar-ID-er i en rad telles én gang.
- patch (medium): `lesFasit` validerer nå status, at lister er strenger, dekket uten bevis, hull med bevis og overlapp mellom `bevis`/`tillatt_i_tillegg` og `forbudte_bevis`.
- patch (low): hull med bevis ble også meldt som feilkobling (dobbeltmelding). Feilkobling gjelder nå bare dekkede krav.
- patch (low): SM-6 avleder hull fra fasitens `status`, radene sjekkes som definert før `!`, og den hardkodede K5-listen er byttet med en sjekk av at fasitens ID-er finnes i loggen.
- false/avvist: cachet rutemodul og «med nøkkel» (demo leser ikke nøkkelen, samme mønster som `kravfasit.test.ts`; `fetch`-stubben fanger nettbruk), duplikat-sitat i svar (start/slutt kommer fra samme `verifiserSitat`), hardkodede fixture-ID-er i sammenlikner-testene (testsett A er fast), tynn spec (oneshot er tilsiktet), `process.cwd()` (prosjektkonvensjon).
- Acceptance Auditor: ingen brudd på AC.
