# Story 5.2: README med demomodus- og K5-forklaring for sensor

## 2026-12-01 kl. 16:00, Thea Wille

### Oppgave
Thea ba Claude ta neste story på lista. Story 5.1 (sammenhengende demoscript) kan ikke bygges ennå, fordi demostøtten og eksporten ligger i åpne PR-er (#17, #19, #25) og story 4.2. Story 5.2 er ren dokumentasjon, så den ble tatt først. Branchen `story-5-2-readme-demomodus` er laget fra main.

### Plan
- Les Story 5.2, testsett A sin README og demostøtten i Rikkes branch (`story-3-6-3-7-bevis-demo-og-tester`: spec 1.13, 3.6, `demo/bevis.json`, Start-tekstene).
- Erstatt «Demomodus er ikke bygget ennå» i README med trinn for trinn, hva sensor skal se, K5-fellen og hvor testsettet ligger.

### Resultat
- **README:** demomodus i seks trinn, en tabell over K1–K5, forklaring av K5-fellen (det lagrede sitatet om reiseleder i Valencia står ikke i Mias svar, så sitatsjekken avviser det og K5 blir hull), og en oversikt over `fixtures/testsett-a/` med `demo/`.
- **Verifisert:** ordlyden (knapper, banner, svar-ID-er, erfaringer) er lest fra koden og fixtures i Rikkes branch. Ingen kode er endret.
- **Ikke verifisert:** README er ikke prøvd mot en kjørende demo, siden demomodus ikke er i main ennå.
- **Sprint-status:** 5-2 er `review`.

### Åpne punkter
- README beskriver flyten slik den blir når #17, #19, #25, #24 («Vis i samtalen») og story 4.2 (eksport) er inne. PR-en bør derfor merges etter #17, #19 og #25.
- Story 5.1 gjenstår. Den bør tas når demostøtten er merget, og Thea bør da gå gjennom README mot den kjørende demoen.
- «Status»-avsnittet øverst i README sier fortsatt «Epic 1». Det bør oppdateres av gruppen.
