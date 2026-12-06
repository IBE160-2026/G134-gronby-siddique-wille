# Chore Rikke opprydding

## 2026-12-06 kl. 16:20 — Rikke V. Gronby

### Oppgave
Rydde opp i status på ny branch `chore-rikke-opprydding` fra main: lukke Å-1 i issues.md, sikre at godkjenning av arkitektur og 30-dagers sletting står i issues.md, og sette Rikke-raden i README til «Ferdig». Ingen kodeendringer.

### Plan
- Sjekke issues.md og README før endring (skrivebeskyttet kartlegging tidligere i økten).
- Endre bare det som mangler, vise diff, committe, pushe og lage PR mot main.

### Resultat
- README.md: Rikke-raden er nå «Ferdig» (fjernet «godkjent av gruppen 4. november (e-post)»).
- `.logs/thea-wille/issues.md`: Å-1 (stack) lukket, løst 2026-11-23 (Next.js 16, kapittel 6). Dette var den eneste åpne forekomsten; Rikkes egen issues.md hadde det allerede lukket.
- `.logs/rikke-v-gronby/issues.md`: arkitekturgodkjenning (Thea og Victoria, 4. nov), 30 dagers sletting av API-data og Node 26 sto allerede; ingen endring.
- Commit 5bd9af8 (README + Theas issues.md). Ingen kodeendringer.
- Kontroll mot AD-7: koden stemmer. Reservetekst gjelder bare når modellen gir tomt/manglende forslag; feilet modellkall gir feilsvar (AD-15), ingen reserve.

### Åpne punkter
- Avklare om AD-7 skal kreve reservetekst også når hele modellkallet feiler (i dag gir det feilsvar etter AD-15, og spinen krever det ikke).
