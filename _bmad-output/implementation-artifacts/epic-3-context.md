# Epic 3 Context: Bevistabell med sporbarhet og hull

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Studenten skal se, krav for krav, hvilken erfaring som dekker kravet. Beviset er et ordrett, verifisert sitat fra studentens egne samtalesvar og har lenken «Vis i samtalen». Krav uten dekning markeres nøytralt som hull med et refleksjonsforslag. Det er dette som gjør produktet troverdig: bevistabellen skal aldri inneholde oppdiktede eller omformulerte påstander. Epicen bygger `/api/bevis` med ekte- og demostøtte, sitatverifisering i kjernen, Bevistabell-flaten med dekket- og hull-rader og «Vis i samtalen»-`Sheet`. I tillegg kommer demosvaret med K5-fellen, som viser sensor at sitatsjekken virker, og kjernetester mot testsett A.

## Stories

- Story 3.1: Bevisrute som kobler krav til erfaring
- Story 3.2: Sitatverifisering i kjernen
- Story 3.3: Kravrad dekket med bevissitat
- Story 3.4: «Vis i samtalen»
- Story 3.5: Kravrad hull med refleksjonsforslag
- Story 3.6: Demomodus for bevistabell med K5-fellen
- Story 3.7: Kjernetester for bevis mot testsett A
- Story 3.8: Ventetilstand og «ingen krav dekket»

## Requirements & Constraints

- For hvert krav vises dekkende erfaring(er) med en bevishistorie i studentens egne ord, uten tillagt innhold. For testsett A skal ≥80 % av kravene som faktisk har en matchende erfaring, bli dekket.
- Sporbarheten skal synes i grensesnittet, ikke bare ligge i datamodellen: ordrett sitat pluss «Vis i samtalen».
- Et krav uten godkjent bevis er et hull. Det får et refleksjonsforslag, nøytral markering og ingen aktiv oppfølging (ingen ny samtale, ingen påkrevd handling). Et hull vises aldri uten forslag.
- Suksessmål som skal kunne testes uten nøkkel: hvert bevis viser til minst én konkret `svar`-ID (K1–K3 mot fasitens `bevis`), krav uten bevis vises som hull med ikke-tomt forslag (K4–K5), og fasitens `forbudte_bevis` skal aldri brukes som bevis for sitt krav. Antall usporbare eller oppdiktede påstander skal være 0.
- Ingen poeng, prosent eller score for match. Ingen tekst om «AI-generert bevis».
- Sitat-, svar- og annonsetekst skal aldri havne i logger eller feilsvar. Der står bare ID-er, feilkoder og Zod-stier.
- Tilgjengelighet: dekket og hull skilles med tekst («Dekket» / «Ikke dekket ennå»), ikke bare med farge. Sitater er semantisk `<blockquote>`/`<q>` og leses opp som «Ditt svar: …». Alt skal nås med tastatur.

## Technical Decisions

- **Kontrakt:** `POST /api/bevis` med `modus: "ekte" | "demo"` og `versjon`. Forespørsel, svar og strukturert modellsvar er Zod-skjemaer i `src/kjerne/skjema.ts`. Modellen foreslår `{ kravId, erfaringId, svarId, sitat }` per dekket krav og et `refleksjonsforslag` for **hvert** krav, fordi et krav kan bli hull først etter sitatsjekken. Prompt i `prompts/bevis.md`, aldri i koden. Ingen strømming. `max_tokens` for steget ligger i `config.ts`.
- **Sitatverifisering (`kjerne/sitat.ts`):** `verifiserSitat()` godtar bare når `normaliser(sitat)` er en delstreng av `normaliser(tekst)` for en `svar`-oppføring. `normaliser` gjør NFC, slår sammen mellomrom inkludert NBSP og linjeskift, trimmer og er case-sensitiv. Funksjonen returnerer `{ svarId, start, slutt }` i **originalteksten**. Sjekken kjører i API-ruten i begge moduser, før noe forlater serveren.
- **Forkastingsregler i ruten:** et bevis forkastes hvis sitatet ikke er ordrett, hvis `erfaringId` er ukjent eller slettet, eller hvis `svarId` ikke er blant erfaringens `kilder`. Ordrette, men feil koblinger fanges ikke av sjekken. De håndteres av promptkvalitet og eval-tester.
- **Visning av sitat:** teksten klippes alltid ut av loggen med `start`/`slutt`, aldri fra modellens streng. Det samme gjelder eksporten i Epic 4.
- **Status utledes i kjernen:** et krav er *dekket* når det har minst ett bevis som består verifiseringen, ellers er det *hull*. Mangler modellens forslag eller er det tomt, setter kjernen inn `STANDARD_REFLEKSJON` fra `kjerne/regler.ts`. UI, eksport og tester bruker samme utledning.
- **Rettelser siteres aldri:** rettet `felt.tekst` og `rettelse`-oppføringer kan brukes som input til koblingen mot krav, men sitater kommer bare fra `svar` (`S…`).
- **Nullstilling og versjon:** en endret erfaring eller fortsatt samtale tømmer bevistabellen, og en endret annonse tømmer krav og bevistabell (`nullstill()`). Svar fra `/api/bevis` med eldre `okt.versjon` forkastes av reduceren.
- **Feilmodell:** `modell_feil` (503), `ugyldig_svar` (502), `mangler_nokkel` (400, `"ekte"` uten nøkkel) og `ugyldig_foresporsel` (400). Ruten prøver aldri på nytt.
- **Demo (AD-11):** `DemoModell` returnerer lagret bevissvar fra `fixtures/testsett-a/demo/`, adskilt fra `fasit.json`. Der har K5 ett bevisst falskt sitat som *eneste* bevis, så verifiseringen synlig gjør K5 til hull.
- **Tester:** `tests/kjerne/` (Vitest, uten nøkkel) kjører mot det lagrede demosvaret og fasiten. Eval mot ekte modell hører til Epic 5.

## UX & Interaction Patterns

- Bevistabellen har én sentrert kolonne (`column-max`) og er en liste med rader, ikke et regneark. Den skal ha mye luft. Overskriften bruker `display`/`display-sm`.
- **Kravrad dekket:** hvitt kort med 1px `border` og 4px venstrestrek i `primary` (ikke `covered`, som er usynlig mot hvitt), og merket «Dekket» (`covered`/`covered-foreground`). Raden viser kravtekst, erfaringsnavn, ett bevissitat og «Vis i samtalen». Ved flere bevis vises «+N bevis til» som shadcn `Collapsible`.
- **Bevissitat:** `quote`-typografi (serif-kursiv), 3px venstrestrek i `quote-mark` og anførselstegn «». Sitatet skal aldri omformuleres.
- **Kravrad hull:** `gap`-flate, 1px stiplet `gap-border`, merket «Ikke dekket ennå» og refleksjonsforslag i formen «Tenk på: …». Aldri rødt, oransje eller varselikoner. `STANDARD_REFLEKSJON`: «Tenk på: har du gjort noe lignende i en jobb, på studiet eller i fritiden, selv om du ikke tenkte på det som erfaring da?»
- **«Vis i samtalen»:** shadcn `Button variant="link"` i `primary`, halvfet. Den åpner `Sheet` fra høyre med hele samtaleloggen, ruller til `id="logg-<svarId>"`, markerer svaret med `covered`-bakgrunn (`transcript-highlight`) og flytter fokus dit. `Esc` lukker, og fokus går tilbake til lenken. Ingen modal oppå modal.
- **Venter:** `Skeleton`-rader med «Kobler krav til erfaringene dine …».
- **Alle krav er hull:** overskriften blir «Ingen av kravene er dekket ennå. Her er noe å tenke på.», uten negativ tone.
- **Feil:** `toast.error` «Noe gikk galt. Prøv igjen.» med «Prøv igjen», og tilstanden bevares.
- **Smal skjerm (`<md`):** bevistabellen stables. Den skal fungere, men er ikke optimalisert.
- Visuell referanse: `docs/ux-designs/.../mockups/bevistabell.html`. Spinene gjelder ved konflikt.

## Cross-Story Dependencies

- 3.2 (`verifiserSitat`/`normaliser`) brukes av 3.1 (ruten), 3.3/3.4 (`start`/`slutt` til visning og markering), 3.6 (K5) og 3.7.
- 3.1 forutsetter Epic 1 (reducer, tellere, versjon, skjema, modelladapter, feilmodell, regler, `id="logg-<svarId>"`-rendring, rettelser fra Oppsummering) og Epic 2 (kravliste med `K`-ID-er og «Bygg bevistabell»).
- 3.3, 3.5 og 3.8 bygger på svaret fra 3.1. 3.4 bygger på 3.3. 3.5 krever `STANDARD_REFLEKSJON` i `regler.ts`.
- 3.6 krever demodata for bevis i `fixtures/testsett-a/demo/`. 3.7 krever både dette demosvaret og `fasit.json`.
- Epic 4 (eksport) bruker dekket/hull-utledningen, sitatklippingen og refleksjonsforslagene herfra. Epic 5 forklarer K5-fellen i README og legger til eval-tester.
