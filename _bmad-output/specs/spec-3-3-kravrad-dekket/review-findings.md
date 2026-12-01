# Review Findings: story 3.3

Kodegjennomgang (`bmad-code-review`) 2026-11-29 av `main...story-3-3-kravrad-dekket`. Fire lag: Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor. Gruppert ga det 21 funn: 8 patch, 2 defer og 11 avvist. Acceptance Auditor fant ingen brudd på de to AC-ene i epics.md eller på CAP-1–CAP-6, og de urørte filene (`bevis.ts`, `sitat.ts`, `/api/bevis`, `regler.ts`, `samtaleflate.tsx`) er ikke endret. Victoria ba om at alle funn ble rettet uten spørsmål. Patchene er tatt med, og `npm test` (578), `npm run lint` og `npm run build` er grønne.

- [x] [Review][Patch] Etter en feil ble «Kobler krav til erfaringene dine …» stående, og «Prøv igjen» fantes bare i toasten, som kan lukkes [src/klient/bevistabell/bevistabellflate.tsx]. Feiltilstand på siden: statusregionen viser «Noe gikk galt. Prøv igjen.», og en «Prøv igjen»-knapp står ved «Tilbake».
- [x] [Review][Patch] Effekten avhang av hele `okt`, så en senere dispatch på siden (f.eks. «Vis i samtalen» i 3.4) ville avbrutt og sendt et betalt modellkall på nytt [src/klient/bevistabell/bevistabellflate.tsx]. Avhenger nå bare av `modus`, `versjon`, `krav`, `erfaringer`, `logg`, `tilstand` og `forsok`.
- [x] [Review][Patch] `h1` var «Bevistabell» mens siden ventet eller manglet krav, mot constrainten «Dette har du å vise til» [src/klient/bevistabell/bevistabellflate.tsx]. Samme overskrift i alle tilstander (testet).
- [x] [Review][Patch] Avbrutt kall var bare testet med en `fetch` som løses, ikke en som avvises med `AbortError`, slik den ekte gjør [tests/klient/bevistabell/api.test.ts]. Test lagt til.
- [x] [Review][Patch] `sendBevis` gir `ok: true` også når reduceren forkaster svaret [src/klient/bevistabell/api.ts]. Doc-kommentaren sier nå at `ok` betyr dispatchet, og en test viser det.
- [x] [Review][Patch] Teksten uten krav ba studenten «bygge bevistabellen» fra Krav, også når kravlisten er tom [src/kjerne/bevistabell.ts]. Nøytral tekst: «… Gå tilbake til Krav.»
- [x] [Review][Patch] `pos`-hjelperen i rendringstesten feilet i stillhet ved skrivefeil og kunne gjøre en dekket rad til hull [tests/klient/bevistabell/bevistabellflate.test.tsx]. Kaster nå.
- [x] [Review][Patch] Urelatert Prettier-endring i `leggTilRettelse` og importen `BevistabellRad` utenfor alfabetisk rekkefølge [src/klient/okt/reducer.ts]. Tilbakestilt og flyttet.
- [x] [Review][Defer] Effekten på siden (kall ved venter, feiltoast, «Prøv igjen») har ingen test, fordi `renderToString` ikke kjører effekter og Vitest kjører i `node` [src/klient/bevistabell/bevistabellflate.tsx] — deferred: krever DOM-testmiljø (samme gap som Samtaleflate). Manuell sjekk i nettleser.
- [x] [Review][Defer] Statusregionen har tekst ved første rendering, så noen skjermlesere kunngjør ikke «Kobler krav …» når siden åpnes [src/klient/bevistabell/bevistabellflate.tsx] — deferred: samme mønster som Kravflate (2.3); bør løses samlet, f.eks. ved å fylle regionen etter mount.

## Rejected

- `false`: `modus === null` gir evig venter. `Flytskall` rendrer ingenting uten startet økt og sender til Start.
- `false`: like bevis i samme rad. `byggBevistabell` fjerner duplikater per `erfaringId|svarId|start|slutt`.
- `false`: to rader med samme `kravId`. Ruten bygger én rad per krav.
- `false`: sporingsfilene mangler i diffen. Sprint-status og sesjonslogg kommer i egne commits etter reviewen.
- `low`: rader med ukjente `kravId` lagres i reduceren. Versjonen garanterer at forespørselen ble sendt med de samme kravene, og `kravrader` ignorerer ukjente.
- `low`: tom erfaringstittel gir «Fra: ». Titler opprettes av modellen og rettes på Oppsummering. Uvanlig, og en reserve krever ny tekst.
- `low`: «Prøv igjen» ved `ugyldig_foresporsel` feiler igjen. Gjentakelsen er alltid studentens valg, uten løkke.
- `low`: StrictMode sender to `POST /api/bevis` i dev. Gjelder bare dev, og det første kallet avbrytes.
- `low`: reducer-testen bruker ID-er som ikke er koblet til `kravrader`. Koblingen er testet i `tests/kjerne/bevistabell.test.ts` og rendringstesten.
- Avvist (designvalg): «Fra:» lister alle erfaringene over ett sitat. Slik er mockupen (`bevistabell.html`), og hvert utfoldet bevis har eget «Fra:».
- Avvist (ordlyd): «Bevistabellen er klar.» i sr-only-statusen er ikke fra EXPERIENCE.md. Den er nå ført som antakelse i specen.
