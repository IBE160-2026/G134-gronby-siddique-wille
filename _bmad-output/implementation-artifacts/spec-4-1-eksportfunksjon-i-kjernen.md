# Spec: Story 4.1, Eksportfunksjon i kjernen

Kilde: `docs/epics.md` (Story 4.1), AD-5, AD-6, AD-7 og AD-8.

## Beslutninger

- **Ren funksjon i kjernen:** `lagEksport({ krav, bevistabell, erfaringer, logg })` i `src/kjerne/eksport.ts` returnerer en tekststreng. Ingen React, Next eller I/O.
- **Sitater hentes fra loggen** med `hentSitat` ut fra lagrede posisjoner (AD-8). Den rettede teksten brukes aldri som sitat. Den står bare i oppsummeringen av erfaringene.
- **Bare verifiserbare bevis kommer med.** Bevis med ukjent svar, ukjent erfaring, posisjoner utenfor teksten eller bare mellomrom droppes. Står et krav igjen uten bevis, er det et hull.
- **Alle gyldige bevis per krav vises**, hver med navnet på erfaringen.
- **Hull** vises som «Ikke dekket ennå.» med refleksjonsforslaget. Er forslaget tomt eller mangler, brukes `STANDARD_REFLEKSJON`. Et krav uten rad i bevistabellen er også et hull.
- **Ingen ID-er** (K1, E1, S3 osv.) i teksten som eksporteres.
- **Oppsummering av erfaringer** tas bare med for fangede erfaringer (`fangedeErfaringer`), og utelates ellers. Uten krav står «Ingen krav er funnet i annonsen.».
- Teksten slutter med ett linjeskift. Funksjonen endrer ikke økten og gir samme tekst for samme input.

## Ikke med

- Kopier-knapp og feilhåndtering ved kopiering (4.2).
- Visning av eksporten i grensesnittet.

## Merk

Hjelpelogikken for refleksjonsforslag dupliserer `forslagEllerStandard` fra PR #23 (Victoria). Kan slås sammen etter at den er merget.

## Filer

- `src/kjerne/eksport.ts`
- `tests/kjerne/eksport.test.ts`

## Resultat

545 tester før, 16 nye. `eslint` og `tsc` (etter `next typegen`) grønne. To bevisste feil (uten trim på forslaget, uten sjekk for tomt sitat) fikk hver en test til å feile.
