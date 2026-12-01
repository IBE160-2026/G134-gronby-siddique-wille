# Review Findings: story 3.4

Kodegjennomgang (`bmad-code-review`) 2026-11-29 av `story-3-5-kravrad-hull...story-3-4-vis-i-samtalen`. Fire lag: Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor. Gruppert ga det 16 funn: 8 patch, 2 defer og 6 avvist. Acceptance Auditor fant ingen brudd på AC-ene i epics.md eller på Victorias krav. `sitat.ts`, `bevis.ts`, `/api/bevis`, `regler.ts`, `samtaleflate.tsx` og 3.1/3.2 er ikke endret. Victoria ba om at alle funn ble rettet uten spørsmål. Patchene er tatt med, og `npm test` (599), `npm run lint` og `npm run build` er grønne.

- [x] [Review][Patch] Lenkene under «+N bevis til» og koblingen lenke → `svarId` var ikke testet [tests/klient/bevistabell/kravraddekket.test.tsx]. Ny test med åpne Collapsible og Sheet uten portal: tre lenker på K2 markerer S2, S3 og S2. Hver lenke viser «Fra samtalen» og «Bevis for: …», og lenken er halvfet med link-stil.
- [x] [Review][Patch] Tittelen «Fra samtalen» ble 16px sans i stedet for 22px serif, fordi `text-base` i SheetTitle kommer etter `type-display-sm` i CSS-en (sjekket i bygget) [src/klient/bevistabell/visisamtalen.tsx]. `type-display-sm` ligger nå på et indre element.
- [x] [Review][Patch] Bredden på Sheet ble ikke overstyrt, fordi variantklassene `data-[side=right]:w-3/4` og `sm:max-w-sm` vinner over vanlige klasser [src/klient/bevistabell/visisamtalen.tsx]. Bredden overstyres nå med samme variant.
- [x] [Review][Patch] Et markert svar nær bunnen kunne gjøre at loggen fulgte bunnen igjen etter `scrollIntoView` og `onScroll`, i motsetning til doc-kommentaren [src/klient/samtale/chatlogg.tsx]. Med `markert` blir `stodNederst` aldri sann.
- [x] [Review][Patch] Globale ID-oppslag (`document.getElementById`) for rulling og `initialFocus` kunne treffe en annen logg [src/klient/samtale/chatlogg.tsx, src/klient/bevistabell/visisamtalen.tsx]. Rullingen slår opp i egen container, og fokuset slår opp i Sheet-innholdet med `CSS.escape`.
- [x] [Review][Patch] `initialFocus` ignorerte AD-5-vernet og kunne sende fokus til en assistentboble uten tabIndex [src/klient/bevistabell/visisamtalen.tsx]. Fokus går nå til svaret bare når ID-en er et svar i loggen, ellers brukes base-ui sin standard.
- [x] [Review][Patch] Fokusringen på det markerte svaret (`ring-ring/50`, grå med 50 % alfa) nådde trolig ikke 3:1 mot `covered` [src/klient/samtale/chatboble.tsx]. Ringen bruker nå `focus:ring-primary` (#1f5e4a mot #e3f0ea).
- [x] [Review][Patch] Etiketten og svaret kunne leses som ett ord av skjermleser, og testhjelperen `bobler` kunne gi tomme negative tester [src/klient/samtale/chatboble.tsx, tests/klient/bevistabell/visisamtalen.test.tsx]. Etiketten har nå sr-only «: » etter seg, og testene sjekker antall bobler før de sjekker negativt.
- [x] [Review][Defer] Rullingen i Chatlogg (bunnen på Samtale, og det markerte svaret uten bunnfølging i Sheet) har ingen automatisk test [src/klient/samtale/chatlogg.tsx] — deferred: krever DOM-testmiljø. Sjekk både Samtale og «Vis i samtalen» manuelt.
- [x] [Review][Defer] At `initialFocus` faktisk flytter fokus til svaret, og at `Esc` gir fokus tilbake til lenken, er ikke testet [src/klient/bevistabell/visisamtalen.tsx] — deferred: non-goal i specen, krever DOM. Sjekkes manuelt på `/bevistabell`.

## Rejected

- `false`: Sheet-ens live-region leser opp nye meldinger. Loggen endres ikke mens man er på Bevistabell (ingen samtale der), og Chatlogg kunngjør ikke meldinger som finnes ved mount.
- `low`: `markert` endres etter mount. Hver lenke har sin egen Sheet med fast `svarId`, og innholdet mountes på nytt ved hver åpning.
- `low`: ingen melding når `svarId` ikke finnes i loggen. `svarId` kommer fra verifiserte bevis (AD-6), og en endret logg nullstiller bevistabellen (AD-14), så tilfellet er i praksis uoppnåelig. Fokus faller da tilbake til base-ui sin standard.
- `low`: `erSvar`-vernet er dobbelt med vernet i Chatboble. Det er bevisst, og begge er testet (assistent-ID og direkte Chatboble-test).
- `low`: `sources: []` og «`markert` på begge» i SPEC. Det følger formatet i de andre specene. Typeforskjellen er nå ført inn i SPEC.
- `low`: endringen i 3.3-testen (`matchAll` i stedet for `match`). Den er nødvendig fordi «Vis i samtalen» nå er første knapp, og den gjelder bare test.
