# Story 4.1: Eksportfunksjon i kjernen

## 2026-12-01 kl. 09:45, Thea Wille

### Oppgave
Thea ba Claude bygge story 4.1 fra `docs/epics.md`. Arbeidet er gjort på branchen `story-4-1-eksportfunksjon`, laget fra main (eb104d7).

### Plan
- Les Story 4.1, AD-5, AD-6, AD-7 og AD-8, `hentSitat` og oppsummeringen.
- Ren funksjon `lagEksport` i `src/kjerne/eksport.ts`. Spec: [spec-4-1-eksportfunksjon-i-kjernen.md](../../_bmad-output/implementation-artifacts/spec-4-1-eksportfunksjon-i-kjernen.md).
- Tester, blant annet mot testsett A (K1 dekket, K5 er hull).

### Resultat
- **Eksporten:** seksjonen «Krav og bevis» med sitater fra loggen, «Ikke dekket ennå.» og refleksjonsforslag for hull, og seksjonen «Erfaringer» for fangede erfaringer. Ingen ID-er i teksten.
- **Verifisert:** 16 nye tester, hele suiten grønn, `eslint` og `tsc` rene. To bevisste feil fikk hver en test til å feile.
- **Ikke verifisert:** `npm run build` (miljøet når ikke Google Fonts). Ingen formell `bmad-code-review`.
- **Sprint-status:** 4-1 er `review`.
- Arbeidet er utført av Claude på Theas Mac. Testene ble kjørt i en egen kopi.

### Åpne punkter
- Hjelpelogikken for refleksjonsforslag dupliserer `forslagEllerStandard` i PR #23. Slå sammen etter merge.
- Kopier-knappen og visningen er story 4.2.
