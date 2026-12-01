# Epic 2 Context: Kravuttrekk fra stillingsannonse

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Studenten limer inn teksten fra én stillingsannonse og får arbeidsgiverens krav trukket ut og vist som en kravliste før bevistabellen bygges. Epicen leverer Annonse- og Krav-flatene, `POST /api/krav` med både ekte modell og demomodus, og automatiske kjernetester mot testsett A. Kravlisten er det Epic 3 kobler erfaringer mot, så det er viktig at kravene trekkes ut riktig og kan testes uten API-nøkkel. Demomodus må også virke, slik at sensor kan prøve flyten.

## Stories

- Story 2.1: Annonsefelt med terskel for «Finn krav»
- Story 2.2: Samtalerute for kravuttrekk
- Story 2.3: Kravliste-side
- Story 2.4: Demomodus for kravuttrekk
- Story 2.5: Kjernetester for kravuttrekk mot testsett A
- Story 2.6: Feilhåndtering ved kravuttrekk

## Requirements & Constraints

- Én stillingsannonse per økt, limt inn som fritekst. Flere annonser per økt er utenfor v1.
- Kravlisten vises alltid til studenten før bevistabellen bygges.
- For testannonse A skal alle definerte krav (K1–K5) trekkes ut, og ingen linjer merket som ikke-krav skal dukke opp som krav. Dette verifiseres automatisk uten nøkkel.
- «Finn krav» er aktiv bare når annonsen har minst `MIN_ANNONSE_TEGN` (200) og høyst `MAKS_ANNONSE_TEGN` (6000) tegn. Grensene sjekkes både i UI og i ruten.
- En tom kravliste er et gyldig resultat og ikke en feil.
- Personvern: annonsetekst, svartekst og sitater skal aldri havne i logger eller feilsvar. Bare ID-er, feilkoder og Zod-stier (`issue.path`, `issue.code`) er tillatt.
- Kostnad: kravuttrekket er ett modellkall per uttrekk. Ruten prøver aldri på nytt selv.
- Tilgjengelighet (WCAG 2.2 AA): alle handlinger kan nås med tastatur, fokusringen arves fra shadcn, og ventetilstander kunngjøres.

## Technical Decisions

- **API-kontrakt:** `POST /api/krav` tar `modus: "ekte" | "demo"`, annonseteksten og `okt.versjon`. Forespørsel, svar og det strukturerte modellsvaret er Zod-skjemaer som defineres én gang i `src/kjerne/skjema.ts`. Modellen kalles med `client.messages.parse` og `output_config.format`, avledet fra det samme skjemaet. Rutens egen Zod-validering er autoritativ. Ingen strømming.
- **Tilstandsløs server:** ruten husker ingenting mellom kall. Annonse og krav ligger bare i klientens øktreducer (én `useReducer` med Context i `src/klient/okt/`). All endring skjer gjennom navngitte handlinger. Ingen `localStorage`, `sessionStorage` eller informasjonskapsler.
- **ID-er:** reduceren tildeler krav-ID-er (`K1`, `K2` …) fra telleren `K` i `okt.tellere`. Tellerne øker bare, og ID-er gjenbrukes aldri. Modellen lager ikke ID-er.
- **Nullstilling og versjonering:** `nullstill()` i kjernen bestemmer hva som tømmes. En endret annonse tømmer krav og bevistabell, mens selve annonseteksten tømmes bare ved «Ny økt». `okt.versjon` øker ved nullstilling, og et svar med eldre versjon enn økten forkastes av reduceren.
- **Modellkall:** alle kall går gjennom `src/server/modell/anthropic.ts`. `max_tokens` for kravsteget, timeout og `maxRetries` settes i `config.ts`. Ikke bruk `temperature`, `top_p` eller `top_k`. Prompten ligger i `prompts/krav.md`, og koden inneholder ingen prompttekst.
- **Feilmodell:** feilsvar har formen `{ feil: { kode, melding } }`. 429/529, timeout og nettverksfeil gir `modell_feil` (503). Ugyldig strukturert svar gir `ugyldig_svar` (502). Brudd på lengdegrensene gir `ugyldig_foresporsel` (400). `"ekte"` uten nøkkel gir `mangler_nokkel` (400).
- **Terskler ett sted:** `MIN_ANNONSE_TEGN`, `MAKS_ANNONSE_TEGN` og de andre grensene ligger i `src/kjerne/regler.ts` og importeres av både UI og rute.
- **Demomodus:** demo kobles inn bak modellgrensesnittet i `src/server/modell/`. `DemoModell` velger lagret svar ut fra steget (ruten). Lagrede kravsvar ligger i `fixtures/testsett-a/demo/`, og fasiten ligger adskilt i `fixtures/testsett-a/fasit.json`. I demo er annonsen låst til `fixtures/testsett-a/annonse-a.md`.
- **Tester:** kjernetestene ligger i `tests/kjerne/` (Vitest), kjører mot testsett A uten `ANTHROPIC_API_KEY` og kjøres alltid. De matcher krav mot fasiten via `nokkelord`. Evalueringstester mot ekte modell hører hjemme i `tests/eval/` (Epic 5).
- **Navngiving:** fagbegreper på norsk uten æøå (`annonse`, `krav`, `kravuttrekk`), alt teknisk på engelsk og UI-tekst på norsk med æøå.

## UX & Interaction Patterns

- Flyten er lineær: Oppsummering → **Annonse** → **Krav** → Bevistabell. Stegindikatoren viser aktivt, fullført og kommende steg. Det finnes ingen fri navigasjon.
- **Annonsefelt:** en stor `Textarea` med plassholderen «Lim inn teksten fra stillingsannonsen». Er teksten for lang, vises grensen, for eksempel «Annonsen er for lang. Maks 6000 tegn.»
- **Kravliste:** en nummerert, skrivebeskyttet liste i et `Card`, med «Bygg bevistabell» for å gå videre og «Tilbake» til Annonse. Krav kan ikke redigeres i v1.
- **Venter på modellen:** `Skeleton`-rader i kravlisten med teksten «Leser annonsen …».
- **Ingen treff:** meldingen «Vi fant ingen tydelige krav i teksten. Sjekk at du limte inn hele annonsen.», og studenten sendes tilbake til Annonse.
- **Feil:** `toast.error` (sonner) med «Noe gikk galt. Prøv igjen.» og knappen «Prøv igjen». Annonseteksten bevares i feltet.
- **Gå tilbake og endre:** endres annonsen, nullstilles kravene og bevistabellen uten at studenten må bekrefte.
- **Demomodus:** demobanneret er alltid synlig, og annonsefeltet er forhåndsutfylt og låst til testannonse A.
- **Layout:** én sentrert kolonne med maks `column-max` og `section-gap` mellom seksjonene. Tonen er du-form og varm, uten fagsjargong og uten poeng eller prosent.

## Cross-Story Dependencies

- Epicen bygger på grunnlaget fra Epic 1: øktreducer, Context og versjonering, Zod-skjema og API-kontrakt, modelladapter med `AnthropicModell` og `DemoModell`, `regler.ts`, feilmodellen, stegindikatoren og demobanneret. Ingenting av dette skal endres i form, bare utvides.
- Annonse-flaten nås fra Oppsummering. Det krever minst én fanget erfaring.
- 2.1 og 2.2 må være på plass før 2.3 og 2.6. 2.4 bruker demodata som 2.5 tester mot. Demosvaret for kravuttrekk og `fasit.json` må derfor finnes i `fixtures/testsett-a/`.
- Epic 3 (`/api/bevis` og bevistabellen) bruker kravlisten med `K`-ID-ene som input. Nullstillingen i 2.3 må også tømme en eksisterende bevistabell.
- Epic 5 bygger det samlede demoscriptet og evalueringstestene mot ekte modell på toppen av kravdemoen og kjernetestene herfra.
