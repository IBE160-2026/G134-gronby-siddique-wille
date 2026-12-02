---
id: SPEC-4-2-4-3-eksportdialog
companions:
  - ../../../docs/ux-designs/ux-G134-gronby-siddique-wille-2026-11-04/DESIGN.md
  - ../../../docs/ux-designs/ux-G134-gronby-siddique-wille-2026-11-04/EXPERIENCE.md
  - ../../implementation-artifacts/spec-4-1-eksportfunksjon-i-kjernen.md
sources: []
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate. Source documents listed in frontmatter are for traceability — consult them only if you need narrative rationale or prose color this contract intentionally omits.

# Story 4.2 og 4.3: Eksportdialog med forhåndsvisning, kopiering og nedlasting av .txt

## Why

Studenten skal kunne ta resultatet med seg og lime det inn i søknaden (FR-8, UX-DR16, UX-DR18). `lagEksport` fra 4.1 lager teksten, men den vises ingen steder ennå. Kopiering kan bli blokkert av nettleseren, og da trengs et alternativ.

## Capabilities

- **CAP-1** Åpne eksporten
  - **intent:** «Eksporter» på Bevistabell viser eksporten før studenten tar den med seg.
  - **success:** `Dialog` åpner med tittel, beskrivelse og nøyaktig strengen fra `lagEksport(okt)` som forhåndsvisning.
- **CAP-2** Kopier
  - **intent:** Eksporten kopieres med ett klikk.
  - **success:**
    - «Kopier» legger nøyaktig eksportteksten på utklippstavlen.
    - En `Toast` bekrefter: «Kopiert. Lim inn hvor du vil.»
    - En ren funksjon er testet uten DOM.
- **CAP-3** Last ned .txt
  - **intent:** Studenten kan lagre eksporten som fil.
  - **success:**
    - «Last ned .txt» laster ned en `.txt`-fil med samme innhold som forhåndsvisningen.
    - Testene viser at innholdet er likt `lagEksport` og at filnavnet slutter på `.txt`.
- **CAP-4** Kopiering feiler
  - **intent:** Studenten får tatt med seg resultatet også når kopiering er blokkert.
  - **success:**
    - Hvis utklippstavlen mangler eller `writeText` avvises, vises `toast.error`: «Kunne ikke kopiere. Marker teksten og kopier selv.»
    - Forhåndsvisningen markeres: den får fokus, og hele teksten er valgt.
    - «Last ned .txt» står fortsatt.
    - En test viser at funksjonen gir `feilet` uten å kaste.

## Constraints

- `lagEksport` i kjernen eier formatet. Dialogen, kopieringen og nedlastingen bruker samme streng og har ingen egen formatlogikk. `src/kjerne/eksport.ts` endres ikke.
- Tynn klient: koden ligger i `src/klient/eksport/`. Det er ingen domenelogikk utenfor `src/kjerne/`.
- `Dialog` legges til i `src/components/ui/dialog.tsx` fra shadcn (base-nova, `@base-ui/react/dialog`) uten at `button.tsx` overskrives. Lukkeknappen har sr-teksten «Lukk».
- Ingen modal oppå modal. Det er én `Dialog`, og ingen annen dialog eller `Sheet` åpnes fra den.
- WCAG 2.2 AA:
  - `Dialog` har tittel og beskrivelse.
  - Forhåndsvisningen er en skrivebeskyttet tekstflate som har etikett og kan få fokus.
  - Kopiresultatet kunngjøres også i en statusregion inne i dialogen, fordi innhold utenfor en modal kan være skjult for skjermleser.
- Kode-identifikatorer er uten æøå, og UI-teksten er på norsk med æøå.
- Testene kjører uten DOM (vitest `environment: node`). Filnavn, filinnhold, kopiering og feilhåndtering testes som rene funksjoner med injisert utklippstavle og dokument.

## Non-goals

- Endringer i formatet eller i `lagEksport` (4.1).
- Eksport fra andre flater enn Bevistabell.
- Demomodus gjennom hele flyten (5.1).
- DOM-tester av åpning, `Esc`, fokusretur og markering.
- Andre filformater enn `.txt`.

## Success signal

- `npm test`, `npm run lint` og `tsc --noEmit` går uten feil.
- Enhetstestene viser:
  - Filnavnet.
  - At filinnholdet er likt `lagEksport`.
  - At kopiering gir `kopiert` når den lykkes og `feilet` når API-et mangler eller avviser.
  - At nedlastingen bruker riktig filnavn og `Blob`.
- Manuelt på `/bevistabell`:
  - «Eksporter» viser forhåndsvisningen.
  - «Kopier» gir toasten, og teksten kan limes inn.
  - «Last ned .txt» gir en fil med samme tekst.
  - Når kopiering er blokkert, vises feiltoasten, teksten er markert og nedlastingen virker.

## Assumptions

- Forhåndsvisningen er en skrivebeskyttet `Textarea`. Da betyr «markeres» `focus()` og `select()`, og studenten kan kopiere selv med tastaturet.
- Filnavnet er `erfaringsgruven-eksport-ÅÅÅÅ-MM-DD.txt` etter lokal dato. Filen er `text/plain;charset=utf-8` uten BOM.
- «Eksporter» vises når bevistabellen er klar, også når ingen krav er dekket. Knappen vises ikke under venting eller når det ikke finnes krav.
- Kopitoastene har fast ID, så gjentatte klikk ikke stabler dem.
- Bekreftelsen er en vanlig toast, ikke `toast.success`, fordi EXPERIENCE.md bare sier `Toast`.
- «Kopier» er primærknappen og «Last ned .txt» sekundær, fordi EXPERIENCE.md kaller nedlastingen «et valg nummer to».
- Åpning, `Esc`, fokusretur og markering i nettleseren testes ikke automatisk, fordi det krever DOM. De sjekkes manuelt.
