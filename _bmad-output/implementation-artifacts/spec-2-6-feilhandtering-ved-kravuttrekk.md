# Spec: Story 2.6, Feilhåndtering ved kravuttrekk

Kilde: `docs/epics.md` (Story 2.6), UX-DR18, AD-14 og AD-15. Bygger på Rikkes story 2.2 (`story-2-2-kravuttrekk`, PR #18) og 2.4/2.5 (PR #19). Grenen er laget fra `story-2-4-2-5-krav-demo-og-tester`, så PR-en kan først merges etter #18 og #19.

## Beslutninger

- **Kravkallet flyttes fra Annonse til Krav.** Økten har ingen forespørselsstatus, og Annonse forlates rett etter «Finn krav». En feil må vises og forsøkes på nytt et sted som fortsatt finnes, så Krav-flaten gjør som Bevistabell-flaten: når annonsen er lagret og kravene mangler (`venter`), sendes kallet derfra.
- **Annonse** lagrer bare teksten (`settAnnonse`) og går til `/krav`. `startKravuttrekk` er fjernet og erstattet av `sendKrav` i `src/klient/annonse/api.ts` (samme form som `sendBevis`: dispatcher `settKrav` med versjonen som ble sendt, gir `avbrutt` ved avbrutt kall, endrer ikke økten ved feil).
- **Feil** (503, 502, nettverk, ukjent svar): `toast.error("Noe gikk galt. Prøv igjen.")` uten tidsavgrensning, med knappen «Prøv igjen». Det finnes også en «Prøv igjen»-knapp på siden, og statusregionen kunngjør feilen. Skjelettet skjules mens feilen står.
- **Annonseteksten bevares**, fordi den ligger i økten (`okt.annonse`) og ikke røres ved feil. «Tilbake» viser den igjen i Annonse.
- **Tom kravliste er ikke en feil.** Den vises som før på Krav-flaten med meldingen «Vi fant ingen tydelige krav i teksten. Sjekk at du limte inn hele annonsen.» og «Tilbake» som primærknapp. Epics.md sier at studenten «sendes tilbake til Annonse». Vi har tolket det som at «Tilbake» er den ene handlingen, så studenten ser meldingen først. Si fra hvis dere heller vil ha en automatisk redirect.
- Uendret annonse med kravene allerede satt gir ingen nytt kall (tilstanden er ikke `venter`).

## Filer

- `src/klient/annonse/api.ts` (`sendKrav`, `lagKravForesporsel` tar bare modus, versjon og annonse)
- `src/klient/annonse/kravuttrekk.ts` (bare `valgtAnnonse`), `src/klient/annonse/annonsesteg.tsx`
- `src/klient/krav/kravflate.tsx`, `src/kjerne/kravliste.ts` (`KRAV_FEILTEKST`)
- Tester: `tests/klient/annonse/{api,annonsesteg,kravuttrekk}.test.*`, `tests/klient/krav/kravflate.test.tsx`

## Resultat

640 tester, `eslint` og `tsc` (etter `next typegen`) grønne. To bevisste feil (dispatch ved feil, feil betingelse for «Prøv igjen») fikk tester til å feile.
