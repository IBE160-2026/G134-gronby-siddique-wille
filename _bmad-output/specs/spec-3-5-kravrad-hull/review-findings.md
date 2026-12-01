# Review Findings: story 3.5

Kodegjennomgang (`bmad-code-review`) 2026-11-29 av `story-3-3-kravrad-dekket...story-3-5-kravrad-hull`. Fire lag: Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor. Gruppert ga det 13 funn: 7 patch, 0 defer og 6 avvist. Acceptance Auditor fant ingen brudd på de to AC-ene i epics.md eller på constraints. `regler.ts`, `bevis.ts`, `sitat.ts`, `/api/bevis`, `bevistabellflate.tsx` og `kravraddekket.tsx` er ikke endret. Victoria ba om at alle funn ble rettet uten spørsmål. Patchene er tatt med, og `npm test` (590), `npm run lint` og `npm run build` er grønne.

- [x] [Review][Patch] Stilen på merket «Ikke dekket ennå» var ikke testet, og merket fikk farge bare ved arv fra `li` [src/klient/bevistabell/kravradhull.tsx, tests/klient/bevistabell/bevistabellflate.test.tsx]. `text-gap-foreground` står nå på merket, og en test sjekker `border`, `border-gap-border` og `text-gap-foreground`, og at det verken har `bg-muted` eller `text-muted-foreground`.
- [x] [Review][Patch] Et forslag med bare usynlige tegn (U+200B–U+200D, U+2060, U+FEFF) ga en hull-rad som så tom ut, i strid med SM-6 [src/kjerne/bevistabell.ts]. Slike tegn telles nå som tomt, med tester.
- [x] [Review][Patch] Funksjonen `refleksjonsforslag()` het det samme som feltet [src/kjerne/bevistabell.ts]. Den er omdøpt til `forslagEllerStandard()`, og kommentaren forklarer at både ruten og kjernen trimmer, mens reserven settes i kjernen.
- [x] [Review][Patch] Lang tekst uten brudd i forslaget kunne flyte ut av raden på smal skjerm [src/klient/bevistabell/kravradhull.tsx]. Avsnittet har nå `break-words`.
- [x] [Review][Patch] Testen «ingen hull-rad har tomt forslag» kunne passere på en tom liste og feilet misvisende på dekkede rader [tests/kjerne/bevistabell.test.ts]. Den filtrerer nå hull, sjekker antallet og deretter hvert forslag.
- [x] [Review][Patch] `radMed` kunne velge feil rad når kravteksten sto i et sitat eller forslag, og klassesjekken antok at `class` var første attributt [tests/klient/bevistabell/bevistabellflate.test.tsx]. Raden velges nå på `h2`, så testen viser også at hull-raden har `h2`, og attributtrekkefølgen spiller ingen rolle.
- [x] [Review][Patch] Nøytralitetstesten var smal, og rendringen var ikke testet for krav uten rad [tests/klient/bevistabell/bevistabellflate.test.tsx]. Testen dekker nå:
  - prefiksene `ring`, `fill`, `stroke` og `outline`
  - fargene `rose` og `yellow`
  - vilkårlige farger (`[#`), `warning`, `<img>`, `aria-live="assertive"` og ⚠
  - ny test: krav uten rad gir hull med `STANDARD_REFLEKSJON`

## Rejected

- `false`: sprint-status er ikke oppdatert. Det gjøres i egen commit etter reviewen.
- `false`: eksporten er ikke knyttet til `kravrader()`. `epic-3-context.md` (Cross-Story Dependencies) sier at Epic 4 bruker dekket/hull-utledningen og refleksjonsforslagene herfra.
- `false`: den stiplede kanten trenger kontrast for ikke-tekst (WCAG 1.4.11). Tilstanden formidles med teksten «Ikke dekket ennå», så kanten er ikke nødvendig for å forstå innholdet.
- `low`: forslaget trimmes både i ruten og i kjernen. Dobbel trimming er ufarlig, og årsaken står i kommentaren.
- `low`: `sources: []` i frontmatter. Det følger formatet i de andre spec-ene, og kildene står i memloggen.
- Ingen defekt: testen «dekkede rader viser ikke refleksjonsforslag» er svak, fordi typen allerede utelukker det. Den beholdes som vern mot regresjon.
