# Review Findings: story 4.2 og 4.3

Kodegjennomgang (`bmad-code-review`) 2026-12-01 av `main...story-4-2-eksportdialog`. Fire lag: Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor. Acceptance Auditor fant ingen brudd på AC-ene i epics.md 4.2/4.3 eller på SPEC. Etter gruppering: 0 decision-needed, 8 patch, 0 defer og 11 avvist. Victoria valgte «Rett alle». Alle 8 er rettet, og `npm test` (777), `npm run lint`, `tsc` og `npm run build` er grønne. En mutasjonssjekk (`logg: []` i `Eksportinnhold`) får den nye koblingstesten til å feile.

- [x] [Review][Patch] Ingen test viser at forhåndsvisningen er `lagEksport(okt)` fra økten. Testen rendrer bare `Eksportvisning` med fast tekst, så koblingen i `Eksportinnhold` kunne droppe et felt uten at noe feiler. Kilde: verification-gap, blind-hunter og acceptance-auditor. [src/klient/eksport/eksportdialog.tsx:62]
- [x] [Review][Patch] Ingen test dekker hvordan kopiresultatet blir til toast, statustekst og markering. Om grenene byttes, eller `toast.error` blir `toast`, går alle testene grønt. Løsning: trekk ut `kopiutfall(resultat)` som ren funksjon og test den. Kilde: verification-gap og acceptance-auditor. [src/klient/eksport/eksportdialog.tsx:84]
- [x] [Review][Patch] Statusregionen kan la være å kunngjøre samme melding to ganger. Når utklippstavlen mangler, kan `""` og meldingen bli committet i samme bilde. Løsning: varier teksten ved gjentakelse i stedet for å tømme den først. Kilde: acceptance-auditor og blind-hunter. [src/klient/eksport/eksportdialog.tsx:86]
- [x] [Review][Patch] Blob-adressen frigjøres etter 0 ms. Safari og eldre Firefox kan da avbryte nedlastingen. Løsning: frigjør den etter 40 s. Kilde: edge-case-hunter og blind-hunter. [src/klient/eksport/handlinger.ts:77]
- [x] [Review][Patch] iOS Safari ignorerer ofte `select()` på en skrivebeskyttet textarea, så «hele teksten er valgt» holder ikke. Løsning: kall også `setSelectionRange(0, lengde)`. Kilde: blind-hunter. [src/klient/eksport/eksportdialog.tsx:98]
- [x] [Review][Patch] Ingen test viser at «Eksporter» mangler når det ikke finnes krav (`krav` er `null` eller `[]`). Kilde: acceptance-auditor og blind-hunter. [tests/klient/bevistabell/bevistabellflate.test.tsx]
- [x] [Review][Patch] `bunnknapper` søker i hele siden uten varsel hvis `</ul>` mangler. Løsning: krev at listen finnes. Kilde: edge-case-hunter og blind-hunter. [tests/klient/bevistabell/bevistabellflate.test.tsx]
- [x] [Review][Patch] Det er rester av generatorformatering i `dialog.tsx`: `<XIcon\n />` er delt over to linjer, og det står en tom linje til slutt. Kilde: blind-hunter. [src/components/ui/dialog.tsx:72]

## Rejected

- `low`: utdatert kopiresultat ved raske gjentatte klikk. Begge kallene skriver samme tekst og gir i praksis samme resultat. Å rette det krever et nytt vern.
- `false`: toast og state etter at dialogen er lukket. Kopieringen er da faktisk utført, så toasten er riktig, og React ignorerer state på en avmontert komponent.
- `low`: `lastNedTekst` uten feilhåndtering, og lenken som blir liggende hvis `click()` kaster. Dette skjer ikke i vanlige nettlesere, og å rette det krever nye grener og en feiltekst som ikke finnes i UX-specen.
- `false`: `document.body` er `null`. Klikkhåndtereren kjører bare i en side som er ferdig rendret.
- `low`: koblingen nedlastingsknapp → `eksportfilnavn(new Date())` er ikke testet. Begge funksjonene er testet hver for seg, og koblingen krever DOM.
- `low`: tittel, beskrivelse og «Lukk» i dialogen er ikke testet. Portalen rendres ikke på serveren, og tekstene kommer rett fra konstanter. Sjekkes manuelt.
- `false`: sprint-status og sesjonslogg mangler. De kommer etter review i arbeidsflyten.
- Avvist fordi rettingen ville vært å endre specen: `sources: []` i SPEC. Det følger formatet i de andre specene, og kildene står i memloggen.
- `false`: `rounded-xl` i stedet for `rounded.lg`. `--radius-xl` = 0,625rem × 1,4 = 14px, som er lik `--radius-lg` (14px).
- `low`: tittelen ligger i en `<span>` for å overstyre typografien. Samme mønster som i `visisamtalen.tsx` (3.4), og det er bare lokal styling, ikke en ny variant.
- `false` (verification-gap, andre funn): `cn` importeres fra `"cn"`. Pakken finnes (clsx + tailwind-merge), alle andre ui-komponenter bruker den, og `tsc` og `build` går grønt.
