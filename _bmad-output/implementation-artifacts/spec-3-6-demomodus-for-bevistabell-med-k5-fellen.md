---
title: 'Story 3.6: Demomodus for bevistabell med K5-fellen'
type: 'feature'
created: '2026-11-30'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `POST /api/bevis` har ingen lagret demosvar. Uten API-nøkkel kan sensor ikke se bevistabellen, og ikke at sitatsjekken (AD-6) avviser oppdiktede bevis (FR-9 delvis, AD-11).

**Approach:** Legg `fixtures/testsett-a/demo/bevis.json` (form `BevisModellSvar`, lest av `DemoModell`) med ordrette sitater for K1–K3, refleksjonsforslag for alle fem krav, og ett bevisst falskt sitat for K5 som eneste bevis. Det falske sitatet har kjent erfaring og `svarId` i erfaringens `kilder`, så det er sitatsjekken alene som avviser det og gjør K5 til hull.

</frozen-after-approval>

## Implementation Notes

- Ny fil: `fixtures/testsett-a/demo/bevis.json`. K5-beviset er `E3`/`S8` med et sitat som ikke står i samtalen. `S8` er i fasitens `forbudte_bevis` for K5, men beviset forkastes av `verifiserSitat`.
- Ingen kodeendring: `DemoModell` og `/api/bevis` støtter allerede demo.
- Tester: `tests/fixtures/demo-bevis.test.ts` (formen, K5-sitatet avvises av `verifiserSitat`, K5 blir hull via ruten uten nøkkel) og delte hjelpere i `tests/fixtures/testsett-a.ts` (gjenbrukes i 3.7).

## Review Triage Log

Kodegjennomgang med bmad-code-review (2026-11-30): Blind Hunter, Edge Case Hunter, Verification Gap, Acceptance Auditor.

- patch (medium): ruttesten sjekket bare `bevis.length > 0` for K1–K3. Nå eksakte svar-ID-er per krav, K4 som hull med forslag, og `kilder`-medlemskap for alle bevis.
- patch (low): K5-sjekken brukte rå `includes`. Bruker nå `normaliser`.
- patch (low): fella var bare beskrevet i prosa. Ny test sjekker at K5 er `felle` i fasiten og at svar-ID-en er i `forbudte_bevis`.
- false/avvist: `process.cwd()` i hjelperne og `stubEnv("")` (prosjektkonvensjon, som `kravfasit.test.ts`), rekkefølge på forslag (bevisst, speiler kravlisten), `DEMO_MAPPE`-env (finnes ikke), tynn spec og manglende logg (oneshot-spec er tilsiktet, sesjonslogg skrives til slutt).
- Acceptance Auditor: ingen brudd på AC.
