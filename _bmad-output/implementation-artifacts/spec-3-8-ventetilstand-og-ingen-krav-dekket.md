# Spec: Story 3.8, Ventetilstand og «ingen krav dekket»

Kilde: `docs/epics.md` (Story 3.8), UX-DR18 og EXPERIENCE.md (Bevistabell).

## Beslutninger

- **Ventetilstand:** mens bevistabellen bygges (`venter`) vises tre `Skeleton`-rader under teksten «Kobler krav til erfaringene dine …». Radene er `aria-hidden` og pulserer bare med `motion-safe`, som på Krav-flaten. Teksten står i statusregionen, så skjermleseren får den. Skjelettet skjules når kallet har feilet (da vises «Prøv igjen»).
- **Ingen krav dekket:** når det finnes krav og alle er hull, er overskriften «Ingen av kravene er dekket ennå. Her er noe å tenke på.». Utledningen ligger i kjernen (`ingenDekket`, `bevisoverskrift` i `src/kjerne/bevistabell.ts`), så UI og tester bruker samme regel. Tom kravliste regnes ikke som «ingen dekket»: den har egen tilstand (`ingen-krav`).
- **Forklaringen «Sitatene er dine egne ord fra samtalen.»** vises ikke når alle er hull, siden det ikke finnes noen sitater.
- Hullradene er uendret (story 3.5): de viser refleksjonsforslag, nøytralt og uten varselfarger.

## Filer

- `src/kjerne/bevistabell.ts`, `src/klient/bevistabell/bevistabellflate.tsx`
- Tester: `tests/kjerne/bevistabell.test.ts`, `tests/klient/bevistabell/bevistabellflate.test.tsx`

## Merk

Victorias story 3.4 (#24) endrer også `bevistabellflate.tsx`. Det kan gi en liten merge-konflikt i den filen.

## Resultat

613 tester, `eslint` og `tsc` (etter `next typegen`) grønne. To bevisste feil (tom liste regnet som «ingen dekket», feil betingelse for skjelettet) fikk tester til å feile.
