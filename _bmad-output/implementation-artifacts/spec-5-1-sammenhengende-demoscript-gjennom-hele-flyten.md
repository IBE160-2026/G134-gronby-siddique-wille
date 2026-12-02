# Spec: Story 5.1, Sammenhengende demoscript gjennom hele flyten

Kilde: `docs/epics.md` (Story 5.1), FR-9, SM-7, AD-6, AD-10, AD-11 og AD-14.

## Beslutninger

- **Demostøtten er bygget route for route** i 1.13 (samtale), 2.4 (krav) og 3.6 (bevis). Denne storyen legger ikke til ny kode, men **låser at delene henger sammen**: én test spiller hele demoen gjennom i rekkefølgen en sensor ville gjort det.
- **Testen** (`tests/fixtures/demoflyt.test.ts`) bruker de ekte rutene (`/api/demo/manus`, `/api/samtale`, `/api/krav`, `/api/bevis`), `DemoModell` mot `fixtures/testsett-a/demo/`, og den ekte reduceren. Den bruker de samme hjelperne som klienten (`lagForesporsel`, `nesteManussvar`, `valgtAnnonse`, `lagKravForesporsel`, `lagBevisForesporsel`). `fetch` er stubbet til å avvise, og `ANTHROPIC_API_KEY` er tom, så testen feiler hvis noe i flyten prøver å nå nettverket.
- **Rekkefølge i testen:** «Prøv demomodus», «Neste» til manuset er spilt av (S1–S12, tre fangede erfaringer, «Gå videre til oppsummering» tilgjengelig), annonsen låst til testannonse A, «Finn krav» (K1–K5), «Bygg bevistabell» (K1–K3 dekket, K4 og K5 hull) og til slutt `lagEksport`.
- **K5-fellen** testes gjennom hele kjeden: det falske sitatet står i modellsvaret, men kommer verken i bevistabellen eller i eksporten.
- Testen sjekker også at en endret annonse tømmer krav og bevistabell (AD-14), og at flyten gir samme resultat hver gang.

## Ikke med

- **Eksportdialogen med «Kopier» og «Last ned .txt»** (siste Given/When/Then i 5.1) er story 4.2 og 4.3 (PR #33, Victoria). Testen bruker `lagEksport`, som dialogen viser. Når #33 er merget, bør noen prøve «Kopier» og «Last ned» i nettleseren etter en demoøkt. Det er ikke dekket av en automatisk test.
- Klikk-for-klikk i nettleseren (komponentene testes hver for seg i sine egne stories).

## Filer

- `tests/fixtures/demoflyt.test.ts`

## Resultat

757 tester, `eslint` og `tsc` (etter `next typegen`) grønne. En bevisst feil (sitatsjekken hoppes over for K5) fikk to av de fire testene til å feile.
