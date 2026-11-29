---
id: SPEC-3-3-kravrad-dekket
companions:
  - ../../../docs/ux-designs/ux-G134-gronby-siddique-wille-2026-11-04/DESIGN.md
  - ../../../docs/ux-designs/ux-G134-gronby-siddique-wille-2026-11-04/EXPERIENCE.md
  - ../../implementation-artifacts/epic-3-context.md
sources: []
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate. Source documents listed in frontmatter are for traceability — consult them only if you need narrative rationale or prose color this contract intentionally omits.

# Story 3.3: Kravrad dekket med bevissitat

## Why

Studenten skal se hvilken erfaring som dekker hvert krav, med et ordrett sitat fra egne samtalesvar som konkret bevis (FR-5, FR-6, UX-DR11, UX-DR13). `/api/bevis` (3.1) og sitatverifiseringen (3.2) finnes, men det finnes ingen Bevistabell-side, intet klientkall og ingen handling som lagrer `okt.bevistabell`. «Bygg bevistabell» på Krav gir i dag 404.

## Capabilities

- **CAP-1** Dekket kravrad
  - **intent:** Et krav med minst ett visbart bevis vises som dekket.
  - **success:** Raden er et hvitt kort med 1px `border` og 4px venstrestrek i `primary`, med merket «Dekket» (`covered`/`covered-foreground`), kravteksten og «Fra: <erfaringsnavn>». Navnene er de unike titlene på erfaringene bevisene bygger på.
- **CAP-2** Bevissitat
  - **intent:** Ett sitat vises direkte i studentens egne ord.
  - **success:**
    - Sitatet står i `<blockquote>` med `type-quote`, kursiv, 3px venstrestrek i `quote-mark` og «».
    - Skjermleseren hører «Ditt svar: …».
    - Teksten klippes ut av loggen med `hentSitat` (`start`/`slutt`), aldri fra modellens streng. En test med kjent loggtekst viser nøyaktig utsnittet.
- **CAP-3** Flere bevis
  - **intent:** Ved flere bevis vises ett sitat, og resten kan foldes ut.
  - **success:** Med N + 1 bevis vises en `Collapsible`-knapp «+N bevis til», som viser resten med eget «Fra:»-navn og sitat. Med ett bevis vises ingen knapp.
- **CAP-4** Bygge bevistabellen
  - **intent:** Når siden åpnes med krav og uten bevistabell, hentes bevistabellen og lagres i økten.
  - **success:**
    - Siden sender `POST /api/bevis` med `modus`, `versjon`, `krav`, `erfaringer` og `logg` fra økten.
    - Ved suksess dispatches `settBevistabell` med versjonen som ble sendt.
    - Ved feil vises `toast.error` «Noe gikk galt. Prøv igjen.» med «Prøv igjen», og økten endres ikke. Siden viser samme feiltekst i statusregionen og en «Prøv igjen»-knapp ved «Tilbake», så et nytt forsøk er mulig også når toasten er lukket.
    - Kallet avbrytes og sendes ikke på nytt når andre deler av økten endres. Det sendes bare på nytt ved «Prøv igjen».
    - Tester med falsk `fetch` dekker suksess, feilkode, nettverksfeil, ukjent form og avbrutt kall.
- **CAP-5** `settBevistabell` i reduceren
  - **intent:** Bare et ferskt svar lagres (AD-14).
  - **success:** Tabellen lagres bare når `versjon === okt.versjon`, `krav !== null` og `bevistabell === null`. Utdatert versjon, et dobbelt svar og `krav = null` forkastes. `settAnnonse` og en rettelse tømmer tabellen etterpå.
- **CAP-6** Plassholdere
  - **intent:** Det 3.5 og 3.8 skal bygge, finnes i enkel form, så siden alltid viser noe meningsfullt.
  - **success:**
    - Et krav uten bevis vises som en enkel rad med kravtekst og «Ikke dekket ennå» (3.5 legger til gap-stil og refleksjonsforslag).
    - Mens tabellen hentes, står «Kobler krav til erfaringene dine …» i `role="status"` (3.8 legger til `Skeleton`).
    - Uten krav vises en forklaring og «Tilbake» til Krav.
    - Plassholderne er merket i koden med story-nummer.

## Constraints

- Ren logikk ligger i `src/kjerne/bevistabell.ts` med Vitest-tester:
  - `bevistabelltilstand(okt)` gir `ingen-krav`, `venter` eller `tabell`.
  - `kravrader(okt)` gir én rad per krav i øktens rekkefølge, med status `dekket` eller `hull` utledet i kjernen (AD-7).
- Et bevis som ikke kan klippes ut (`hentSitat` gir `null`), eller som peker på en ukjent erfaring, vises ikke. Står kravet da uten bevis, er det et hull. Ingenting usporbart vises (AD-6).
- `src/kjerne/bevis.ts`, `src/kjerne/sitat.ts`, `/api/bevis`-ruten, `regler.ts` og `samtaleflate.tsx` endres ikke.
- Klientkallet ligger i `src/klient/bevistabell/api.ts`, i samme form som `samtale/api.ts`:
  - `lagBevisForesporsel(okt)` bygger forespørselen uten I/O.
  - `hentBevistabell` validerer mot `BevisSvar`/`FeilSvar`.
  - `sendBevis` dispatcher.
  - Klienten prøver aldri på nytt selv (AD-15).
- Ruten er `src/app/(flyt)/bevistabell/page.tsx` i `Flytskall`, med `metadata.title` «Bevistabell – Erfaringsgruven».
- Siden har `h1` «Dette har du å vise til» i alle tilstander, én kolonne med `max-w-column-max` og 12px mellom radene.
- `Collapsible` legges til som shadcn-komponent i `src/components/ui/collapsible.tsx` på `@base-ui/react/collapsible`.
- WCAG 2.2 AA:
  - Én `h1`, og radene ligger i en liste.
  - Dekket skilles med teksten «Dekket», ikke bare med farge.
  - Sitatet står i `<blockquote>`.
  - Alt nås med tastatur, og fokusringen kommer fra shadcn.
- Ingen localStorage, sessionStorage eller cookies med øktinnhold, og ingen sitat- eller svartekst i logger (AD-12).
- Kode-identifikatorer er uten æøå, og UI-teksten er på norsk med æøå. Ingen poeng, prosent eller score.

## Non-goals

- «Vis i samtalen» og `Sheet` (3.4). Raden har en merket plass for lenken.
- Hull-stil, refleksjonsforslag og `STANDARD_REFLEKSJON` (3.5).
- `Skeleton`-venting og overskriften for «ingen krav dekket» (3.8).
- Demomodus for bevis (3.6) og kjernetester mot testsett A (3.7).
- Eksport (Epic 4).
- DOM-tester med klikk. Hva som vises, testes med `renderToString`.

## Success signal

- `npm test`, `npm run lint` og `npm run build` går uten feil.
- Med en økt der K1 har ett bevis og K2 har tre, viser `/bevistabell`:
  - to «Dekket»-rader med «Fra: …» og ordrett sitat i `<blockquote>`
  - «+2 bevis til» bare på K2
- Et krav uten bevis vises med «Ikke dekket ennå».
- Et svar med utdatert versjon endrer ikke økten.

## Assumptions

- Ingressen er «Sitatene er dine egne ord fra samtalen.», uten «N av M krav er dekket» fra mockupen, så den ikke leses som en score. UX kan endre dette.
- Feiltoasten er med selv om feilhåndtering ikke er en egen AC, fordi siden ellers blir stående i venter etter en feil.
- «Fra:» viser de unike erfaringstitlene i bevisenes rekkefølge. Hvert utfoldet bevis viser sitt eget «Fra:»-navn.
- UX-DR11 nevner «Vis i samtalen» i raden, men lenken hører til 3.4 (UX-DR14) og regnes ikke som et avvik i 3.3.
- «Tilbake» går til `/krav`. «Eksporter» kommer i Epic 4.
- Statusregionen kunngjør «Bevistabellen er klar.» (sr-only) når tabellen er bygget. Teksten er ikke fra EXPERIENCE.md, og UX kan endre den.
