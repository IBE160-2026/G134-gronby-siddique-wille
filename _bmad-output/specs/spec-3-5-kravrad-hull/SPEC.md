---
id: SPEC-3-5-kravrad-hull
companions:
  - ../../../docs/ux-designs/ux-G134-gronby-siddique-wille-2026-11-04/DESIGN.md
  - ../../../docs/ux-designs/ux-G134-gronby-siddique-wille-2026-11-04/EXPERIENCE.md
  - ../../implementation-artifacts/epic-3-context.md
  - ../spec-3-3-kravrad-dekket/SPEC.md
sources: []
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate. Source documents listed in frontmatter are for traceability — consult them only if you need narrative rationale or prose color this contract intentionally omits.

# Story 3.5: Kravrad hull med refleksjonsforslag

## Why

Studenten skal se hvilke krav hen ikke har dekning for ennå. Markeringen skal være tydelig, men ikke dømmende, og hvert hull skal ha et forslag til hva hen kan tenke på (FR-7, UX-DR12, AD-7, SM-6). Story 3.3 laget hull-raden som en plassholder uten stil og uten forslag, og kjernen setter ennå ikke inn `STANDARD_REFLEKSJON`.

## Capabilities

- **CAP-1** Hull-rad
  - **intent:** Et krav uten bevis som kan vises, markeres nøytralt som hull.
  - **success:**
    - Raden har `gap`-flate, 1px stiplet `gap-border`, kravtekst i `gap-foreground` og merket «Ikke dekket ennå».
    - Merket har kant i `gap-border` og tekst i `gap-foreground`.
    - `renderToString` viser `bg-gap`, `border-dashed` og `border-gap-border`. Den viser ingen `bg-covered`, ingen `destructive`, ingen røde eller oransje klasser og ingen ikoner (`svg`).
- **CAP-2** Refleksjonsforslag
  - **intent:** Hull-raden viser forslaget fra kjernen.
  - **success:** En rendringstest viser modellens forslag ordrett. Mangler forslaget eller er det tomt, viser den `STANDARD_REFLEKSJON`.
- **CAP-3** Standardforslag i kjernen (AD-7, SM-6)
  - **intent:** Et hull vises aldri uten forslag.
  - **success:**
    - `kravrader()` setter inn `STANDARD_REFLEKSJON` (via `forslagEllerStandard()`) når forslaget er tomt, bare har mellomrom eller usynlige tegn (U+200B–U+200D, U+2060, U+FEFF), eller når kravet mangler rad i bevistabellen.
    - Et ikke-tomt forslag beholdes, trimmet.
    - Kjernetester dekker alle tilfellene.

## Constraints

- Reserveteksten settes i `kravrader()` i `src/kjerne/bevistabell.ts`. UI-et viser bare `rad.refleksjonsforslag` og har ingen egen reserve, så UI, eksport og tester bruker samme utledning (AD-7).
- `STANDARD_REFLEKSJON` importeres fra `src/kjerne/regler.ts`. Disse endres ikke:
  - `regler.ts`
  - `bevis.ts`
  - `sitat.ts`
  - `/api/bevis`
- Forslaget vises bare for hull, aldri for dekkede rader.
- Ingen varselikoner, ingen rød eller oransje farge og ingen `destructive`. Hull-raden har ingen knapp, ingen oppfølging og ingen påkrevd handling (FR-7).
- WCAG 2.2 AA:
  - Hull skilles fra dekket med teksten «Ikke dekket ennå», ikke bare med farge.
  - `gap-foreground` på `gap` er kontrastsjekket i `scripts/kontrast.mjs` (4.5:1).
  - Raden er et `li` med `h2`, som dekket-raden.
- I 3.3-koden endres bare det 3.5 krever: `kravradhull.tsx` skrives om, og `kravrader()` får reserveteksten. `bevistabellflate.tsx` og `kravraddekket.tsx` endres ikke.
- Kode-identifikatorer skrives uten æøå, og UI-teksten er norsk med æøå.

## Non-goals

- «Vis i samtalen» (3.4).
- Ventetilstand og overskriften «Ingen av kravene er dekket ennå …» (3.8).
- Demomodus og K5-fellen (3.6), og kjernetester mot testsett A (3.7).
- Endringer i prompten eller i modellens forslag.
- DOM-tester med klikk.

## Success signal

- `npm test`, `npm run lint` og `npm run build` går uten feil.
- Med K3 uten bevis og forslaget «Tenk på: regneark?» viser `/bevistabell` en sandfarget, stiplet rad med «Ikke dekket ennå» og «Tenk på: regneark?».
- Med tomt forslag viser raden `STANDARD_REFLEKSJON`.
- Ingen hull-rad i noen test har tomt forslag.

## Assumptions

- Modellens forslag vises ordrett (trimmet), uten at «Tenk på:» legges til. Prompten ber allerede om den formen, og kjernen omskriver ikke modelltekst.
- Merket «Ikke dekket ennå» følger mockupen (`.tag.g`): kant og tekst, uten fylt bakgrunn.
- Forslaget vises som vanlig tekst i `gap-foreground`, ikke som sitat. Det er systemets ord og ikke studentens, og DESIGN.md skiller de to visuelt.
