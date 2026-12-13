# Erfaringsgruven

Erfaringsgruven er en web-app som hjelper studenter å se hva de allerede har gjort. Studenten forteller om jobber, frivillig arbeid og prosjekter i en samtale, limer inn en stillingsannonse og får en tabell som viser hvilke av egne erfaringer som dokumenterer hvert krav. Krav uten bevis markeres som hull. Verktøyet finner ikke på noe, og alle bevis kan spores til studentens egne svar.

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng), gruppe G134.

## Medlemmer

- Rikke V. Gronby
- Victoria Y. Siddique
- Thea R. Wille

## Status

Planleggingen er ferdig, og alle epics er bygget og merget: samtale, kravuttrekk, bevistabell, eksport og valgfrie evalueringstester mot ekte modell (story 5.3, kjøres med `npm run eval` og en egen API-nøkkel). Demomodusen går gjennom hele flyten uten API-nøkkel. Fremdriften står i [sprint-status.yaml](_bmad-output/implementation-artifacts/sprint-status.yaml).

## Arbeidsfordeling

| Del | Ansvarlig | Status |
|---|---|---|
| BMAD-installasjon, product brief og PRD-utkast | Thea | Ferdig |
| UX | Victoria | Ferdig |
| Arkitektur og testsett | Rikke | Ferdig |
| Arbeidsfordeling | Alle | Skriftlig bekreftet 3. november (e-post) | 
| Gjennomgang av PRD og antagelser | Alle | Ferdig (5. november) |
| Epics og stories | Alle | Ferdig (final) |

## Planleggingsdokumenter

- [Product brief](docs/product-brief.md)
- [Tilbakemelding på product brief](docs/tilbakemelding-product-brief.md)
- [PRD](docs/prds/prd-G134-gronby-siddique-wille-2026-11-02/prd.md)
- [UX: DESIGN.md](docs/ux-designs/ux-G134-gronby-siddique-wille-2026-11-04/DESIGN.md)
- [EXPERIENCE.md](docs/ux-designs/ux-G134-gronby-siddique-wille-2026-11-04/EXPERIENCE.md)
- [Arkitektur-spine](docs/architecture/architecture-G134-gronby-siddique-wille-2026-11-04/ARCHITECTURE-SPINE.md)
- [Arkitektur: valg og begrunnelser](docs/architecture/architecture-G134-gronby-siddique-wille-2026-11-04/arkitektur-begrunnelse.md)
- [Testsett A: fiktiv student, annonse og fasit](fixtures/testsett-a/README.md)


## Prosess og KI-bruk

Prosjektet er bygget med BMAD-metoden og Claude Code. Sporene etter prosessen ligger i repoet:

- [`prompts/`](prompts/): promptene appen sender til modellen (samtale, kravuttrekk, bevis)
- [`_bmad-output/implementation-artifacts/`](_bmad-output/implementation-artifacts/): spesifikasjon per story, epic-kontekst og [sprint-status.yaml](_bmad-output/implementation-artifacts/sprint-status.yaml)
- [`docs/epics.md`](docs/epics.md): epics og stories
- [`.logs/`](.logs/): en øktlogg per medlem og story, med hva KI gjorde, hva vi rettet og hvilke valg vi tok
- [Pull requests](https://github.com/IBE160-2026/G134-gronby-siddique-wille/pulls?q=is%3Apr): hver story kommer inn via en PR som de andre gjennomgår, de fleste med to godkjenninger. Kodegjennomgangen står i PR-kommentarene.
- [`.claude/skills/`](.claude/skills/) og [`_bmad/`](_bmad/): BMAD-rammeverket og skillene vi brukte

## Kjøre appen

Appen kjører bare lokalt på din egen maskin. Den har ingen innlogging, database eller hosting.

1. Installer [Node.js 26 LTS](https://nodejs.org/), versjon 26.13.0 eller nyere 26.x. Sjekk med `node --version`.
2. Klon repoet, gå inn i mappen og installer avhengighetene:

   ```sh
   git clone https://github.com/IBE160-2026/G134-gronby-siddique-wille.git
   cd G134-gronby-siddique-wille
   npm install
   ```

   Bruker du nvm eller fnm, velger `nvm use` / `fnm use` riktig Node-versjon fra `.nvmrc`.

3. Valgfritt: kopier `.env.example` til `.env.local` og fyll inn din egen API-nøkkel fra [Anthropic Console](https://console.anthropic.com/). Dette trengs bare for ekte modus. Bruk av API-et koster penger og krever betaling satt opp i Console.

   ```sh
   cp .env.example .env.local        # macOS/Linux
   copy .env.example .env.local      # Windows (cmd)
   ```

   `.env.local` er gitignored og skal aldri committes. Start utviklingsserveren på nytt etter at du har endret fila, fordi Next.js leser den bare ved oppstart.
4. Start utviklingsserveren:

   ```sh
   npm run dev
   ```

5. Åpne adressen terminalen viser, vanligvis <http://127.0.0.1:3000>. Serveren lytter bare på `127.0.0.1`, så appen kan ikke nås fra andre maskiner. `localhost` virker vanligvis også, men `127.0.0.1` er sikrest.

Andre kommandoer:

| Kommando | Hva den gjør |
|---|---|
| `npm test` | Kjører alle automatiske tester (Vitest) |
| `npm run lint` | Sjekker koden med ESLint |
| `npm run build` | Kjører kontrastsjekken, lager et produksjonsbygg og sjekker TypeScript |
| `npm start` | Kjører produksjonsbygget på `127.0.0.1` (etter `npm run build`) |
| `npm run kontrast` | Sjekker at fargeparene i temaet oppfyller WCAG 2.2 AA-kontrast |

### Mappestruktur

| Mappe | Innhold |
|---|---|
| `src/app/` | Sidene og API-rutene (Next.js App Router) |
| `src/components/` | Grensesnittkomponenter |
| `src/kjerne/` | Ren forretningslogikk uten rammeverk: terskelregler, sitatsjekk (AD-6), bevistabell, eksport |
| `src/klient/` | Tilstand og logikk i nettleseren |
| `src/server/` | Modelladapter og serverkode. Bare her leses API-nøkkelen |
| `tests/` | Automatiske tester, speilet etter `src/` |
| `fixtures/` | Testsett A: fiktiv student, annonse og lagrede modellsvar |
| `docs/` | Planleggingsdokumenter |

### Testing

`npm test` kjører testene uten API-nøkkel og uten nettverk, siden de bruker de lagrede svarene i `fixtures/testsett-a/`. Testene dekker kjernen (terskelregler, sitatsjekken som avviser oppdiktede bevis, bevistabell og eksport), API-kontrakten og grensesnittet. `npm run lint` og `npm run build` kjøres før hver PR.

Tester mot den ekte modellen er valgfrie og kjøres med `npm run eval`. De krever din egen `ANTHROPIC_API_KEY` i `.env.local`, og bruk av API-et koster penger. Demomodus (se under) og en manuell gjennomgang av demoflyten dekker det vi ikke tester automatisk.

### Demomodus uten API-nøkkel

Demomodus spiller av lagrede svar for den fiktive studenten Mia i [testsett A](fixtures/testsett-a/README.md) i stedet for å kalle Anthropic. Den trenger ingen API-nøkkel og ingen `.env.local`. Alt du trenger er `npm install` og `npm run dev`.

Slik prøver du den:

1. Åpne appen. På Start krysser du av for «Jeg har lest dette og vil starte», og trykker **Prøv demomodus**. Et banner øverst viser «Demomodus – eksempelsvar, ingen API-nøkkel» hele veien.
2. **Samtale:** Trykk **Neste** for å spille av Mias svar ett om gangen. Spørsmålene og erfaringskortene i sidepanelet fylles ut som i en ekte økt. Når manuset er ferdig, blir «Neste» til **Gå videre til oppsummering**.
3. **Oppsummering:** Mias tre erfaringer (butikkjobb, gruppeoppgave og utveksling) står med rolle, handling og resultat.
4. **Annonse:** Feltet er låst til testannonse A. Trykk **Finn krav**.
5. **Krav:** Du ser de fem kravene i annonsen. Trykk **Bygg bevistabell**.
6. **Bevistabell:** Se «Hva du skal se etter» under. Fra bevistabellen kan du eksportere resultatet.

Svarene er lagret, så alt kommer i samme rekkefølge hver gang. Demomodus tester altså ikke selve språkmodellen. Den viser flyten og at appens egne sjekker virker.

#### Hva du skal se etter

Tre av de fem kravene er dekket, og to er hull:

| Krav | Resultat i demomodus |
|---|---|
| K1 Kundekontakt under tidspress | Dekket, med sitater fra Mias svar om kassa i sportsbutikken |
| K2 Lede eller koordinere en gruppe | Dekket, med sitater fra gruppeoppgaven |
| K3 Engelsk muntlig og skriftlig | Dekket, med sitater fra utvekslingssemesteret |
| K4 Excel med formler og pivottabeller | Hull, med refleksjonsforslag |
| K5 Reiselivsbransjen | **Hull, med vilje** |

Hvert sitat i bevistabellen er klippet ut ordrett fra det Mia skrev, og lenken «Vis i samtalen» tar deg til svaret.

#### K5 er en felle

Det lagrede modellsvaret for K5 påstår at Mia har «jobbet en sommer som reiseleder for en turoperatør i Valencia». Det har hun ikke skrevet noe sted. Mia har bare vært på utveksling og på private reiser, og det er ikke erfaring fra reiselivsbransjen.

Appen sjekker alle sitater mot samtalen før de vises (AD-6). Sitatet for K5 finnes ikke ordrett i Mias svar, så det blir avvist, og K5 vises som hull i stedet for som dekket. Slik ser du i praksis at verktøyet ikke finner på bevis, selv når modellen gjør det. Den samme sjekken gjelder i ekte modus.

#### Testsettet

Alt demomodus bruker, ligger i `fixtures/testsett-a/`:

| Fil eller mappe | Innhold |
|---|---|
| `student.json` | Mias samtale (svar S1–S13) og de tre erfaringene |
| `annonse-a.md` | Testannonse A med fem krav |
| `fasit.json` | Fasit for hva som skal være dekket og hva som skal være hull |
| `demo/` | De lagrede modellsvarene: `samtale.json`, `manus.json`, `krav.json` og `bevis.json` |

Hva testsettet inneholder og hvordan fasiten er bygget, står i [fixtures/testsett-a/README.md](fixtures/testsett-a/README.md). De automatiske testene (`npm test`) bruker de samme filene.

I ekte modus sendes svarene dine kryptert til Anthropic API. Appen selv lagrer ingenting. Anthropic sletter API-data innen 30 dager, men samtaler som flagges for brudd på bruksvilkårene kan lagres i opptil 2 år ([kilde](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data)).
