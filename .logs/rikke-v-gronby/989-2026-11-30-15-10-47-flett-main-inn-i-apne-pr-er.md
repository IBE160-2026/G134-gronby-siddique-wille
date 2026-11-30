# Flett main inn i åpne PR-er

## 2026-11-30 kl. 15:10 — Rikke V. Gronby

### Oppgave
Løse merge-konfliktene i de tre åpne PR-ene mot main etter at 2.3, 3.1 og 3.2 ble flettet inn: story-1-13-demo-samtale, story-2-2-kravuttrekk og story-2-4-2-5-krav-demo-og-tester. Alle statuser i sprint-status.yaml og alle punkter i issues.md og deferred-work.md skulle beholdes. Ingen PR.

### Plan
- story-1-13-demo-samtale: flett inn origin/main.
- story-2-2-kravuttrekk: flett inn origin/main, `PromptNavn = "samtale" | "krav" | "bevis"`.
- story-2-4-2-5-krav-demo-og-tester: flett inn story-2-2-kravuttrekk og deretter story-1-13-demo-samtale.
- Kjør test, lint og build etter hver gren, og push.

### Resultat
- **story-1-13-demo-samtale** (d6c2b8d): konflikter i issues.md og deferred-work.md (begge sider beholdt) og `last_updated` i sprint-status.yaml (nyeste, 14:30). 558 tester grønne, lint og build ok. Pushet.
- **story-2-2-kravuttrekk** (711d652): `src/server/prompt.ts` → `"samtale" | "krav" | "bevis"`. I `src/klient/annonse/annonsesteg.tsx` var det bare doc-kommentaren som var i konflikt; beholdt 2.2-versjonen, siden kravkallet nå finnes. sprint-status: 2.2 `done`, 2.3 `review`, 3.1 `done`, 3.2 `review`. 579 tester grønne, lint og build ok. Pushet.
- **story-2-4-2-5-krav-demo-og-tester** (5eaba9b, 782007d): bare konflikter i issues.md, deferred-work.md og sprint-status.yaml (2.3 `review`, 2.4 og 2.5 `done`). `Annonsesteg` med `demoAnnonse` ble flettet automatisk. 636 tester grønne, lint og build ok. Pushet.
- Lukket tre flettepunkter i issues.md (PromptNavn, «Merge 2.2 sammen med 2.3», «Merge med 2.3: Annonsesteg …»).

### Åpne punkter
Ingen nye. Demoflyten er ikke prøvd i nettleseren etter flettingen (står fra før i issues.md).
