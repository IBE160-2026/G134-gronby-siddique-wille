---
id: SPEC-3-4-vis-i-samtalen
companions:
  - ../../../docs/ux-designs/ux-G134-gronby-siddique-wille-2026-11-04/DESIGN.md
  - ../../../docs/ux-designs/ux-G134-gronby-siddique-wille-2026-11-04/EXPERIENCE.md
  - ../../implementation-artifacts/epic-3-context.md
  - ../spec-3-3-kravrad-dekket/SPEC.md
sources: []
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate. Source documents listed in frontmatter are for traceability — consult them only if you need narrative rationale or prose color this contract intentionally omits.

# Story 3.4: «Vis i samtalen»

## Why

Studenten skal kunne se hvert bevis der det sto i samtalen, så sporbarheten vises i grensesnittet og ikke bare ligger i datamodellen (FR-6, UX-DR14). Story 3.3 laget to merkede plasser for lenken i `kravraddekket.tsx`, men prosjektet har ingen `Sheet` og ingen visning av loggen utenfor Samtale.

## Capabilities

- **CAP-1** Åpne samtalen
  - **intent:** «Vis i samtalen» ved et bevis åpner hele samtaleloggen fra høyre.
  - **success:**
    - Lenken står ved det første sitatet og ved hvert bevis under «+N bevis til». Den er en knapp med link-stil.
    - `Sheet` åpner fra høyre med tittelen «Fra samtalen», «Bevis for: <kravtekst>» og alle spørsmål og svar i loggens rekkefølge. Rettelser vises ikke.
- **CAP-2** Markert svar
  - **intent:** Svaret beviset bygger på skiller seg ut.
  - **success:**
    - Oppføringen `id="logg-<svarId>"` får `covered`-bakgrunn og `covered-foreground`, etiketten «Ditt svar, brukt som bevis», `tabIndex=-1` og synlig fokusring.
    - En rendringstest viser at bare den boblen er markert.
    - En `svarId` som ikke er et svar, f.eks. `A1`, markerer ingenting (AD-5).
- **CAP-3** Rulling og fokus
  - **intent:** Studenten havner rett på svaret, og kommer tilbake der hen var.
  - **success:**
    - Når `Sheet` åpner, rulles loggen til det markerte svaret, og fokus flyttes dit (`initialFocus`).
    - `Esc` lukker `Sheet`, og fokus går tilbake til lenken som åpnet den (base-ui sin `finalFocus` til triggeren).
    - `Chatlogg` ruller ikke til bunnen når et svar er markert.

## Constraints

- `Sheet` legges til som shadcn-komponent i `src/components/ui/sheet.tsx`, bygget på `@base-ui/react/dialog` på samme måte som `collapsible.tsx` og `alert-dialog.tsx`. Lukkeknappen har sr-teksten «Lukk».
- `Chatlogg` og `Chatboble` gjenbrukes. De får bare valgfrie tillegg, og når disse ikke er satt, oppfører de seg som før. `Chatlogg` får `markert` som svar-ID og følger da aldri bunnen. `Chatboble` får `markert` som boolsk verdi. Samtale-flaten endres ikke.
- Bare svar kan markeres (AD-5). Markeringen krever `rolle: "student"` og at ID-en er lik `svarId`.
- Ingen modal oppå modal: bare én `Sheet` er åpen om gangen, og ingen dialog åpnes fra innsiden av den.
- Disse endres ikke:
  - `sitat.ts`
  - `bevis.ts`
  - `/api/bevis`
  - `regler.ts`
  - `samtaleflate.tsx`

  Koden fra 3.3 og 3.5 endres bare der lenken settes inn.
- WCAG 2.2 AA:
  - `Sheet` har tittel og beskrivelse.
  - Fokusfelle og `Esc` kommer fra base-ui.
  - Det markerte svaret har synlig fokusring.
  - `covered-foreground` på `covered` er kontrastsjekket i `scripts/kontrast.mjs`.
- Kode-identifikatorer er uten æøå, og UI-teksten er på norsk med æøå.

## Non-goals

- Ventetilstand og «ingen krav dekket» (3.8).
- Demomodus (3.6).
- Eksport (Epic 4).
- Navigasjon til Samtale-siden fra lenken.
- DOM-tester av åpning, `Esc` og fokusretur.

## Success signal

- `npm test`, `npm run lint` og `npm run build` går uten feil.
- Rendringstester viser «Vis i samtalen» ved hvert sitat. Utdraget av samtalen viser hele loggen, der bare `logg-<svarId>` er markert med `bg-covered` og etiketten.
- Manuelt på `/bevistabell`:
  - Klikk på «Vis i samtalen» åpner loggen fra høyre, rullet til det markerte svaret, og fokus står på svaret.
  - `Esc` lukker loggen, og fokus står igjen på lenken.

## Assumptions

- Hver «Vis i samtalen» er sin egen `Sheet` med egen trigger, så base-ui returnerer fokus til riktig lenke uten egen fokuslogikk.
- `Sheet` er bredere enn shadcn-standarden (`sm:max-w-md` i stedet for `sm:max-w-sm`), så chatboblene får plass. Komponenten selv er uendret, og bredden settes der den brukes.
- Fokusringen på det markerte svaret er i `primary`, så den har 3:1 mot `covered`.
- Innholdet (`Samtaleutdrag`) er en egen komponent. Da kan det testes med `renderToString`, siden portalen ikke rendres på serveren.
- Etiketten «Ditt svar, brukt som bevis» og tittelen «Fra samtalen» / «Bevis for: …» følger mockupen (tilstand B). Lenken er uten «→», slik EXPERIENCE.md og AC skriver den.
- `Esc` og fokusretur testes ikke automatisk, fordi det krever DOM. Begge kommer fra base-ui Dialog og sjekkes manuelt.
