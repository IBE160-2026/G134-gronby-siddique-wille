/**
 * Eksporten (FR-8, AD-8, EXPERIENCE.md Eksportdialog).
 *
 * `lagEksport` eier formatet. «Kopier» og «Last ned .txt» (story 4.2 og 4.3)
 * bruker den samme teksten, så de aldri kan vise ulikt innhold. Alt er ren
 * tekst uten ID-er eller andre systeminterne referanser, så den kan limes inn
 * og leses uten verktøyet.
 *
 * Bevissitatene klippes alltid ut av samtaleloggen med posisjonene som er
 * lagret i bevistabellen (`hentSitat`), også når erfaringen er rettet på
 * Oppsummering. Den rettede teksten brukes bare i oppsummeringen av erfaringene
 * (AD-8). Et bevis som ikke lar seg spore til et studentsvar i loggen, tas ikke
 * med, og et krav uten noe bevis igjen regnes som hull.
 */

import type { Okt } from "./okt";
import { fangedeErfaringer, visningsnavn } from "./oppsummering";
import { STANDARD_REFLEKSJON } from "./regler";
import { hentSitat } from "./sitat";
import type { Bevis, BevistabellRad, Erfaring, Krav, LoggOppforing } from "./skjema";

export type Eksporttilstand = Pick<Okt, "krav" | "bevistabell" | "erfaringer" | "logg">;

export const OVERSKRIFT_KRAV = "Krav og bevis";
export const OVERSKRIFT_ERFARINGER = "Erfaringer";
export const IKKE_DEKKET = "Ikke dekket ennå.";
export const INGEN_KRAV = "Ingen krav er funnet i annonsen.";

/** Mellomrom i begynnelsen av linje 2 og utover, så en flerlinjet tekst henger sammen. */
function innrykk(tekst: string, mellomrom: number): string {
  return tekst.replace(/\r?\n/g, `\n${" ".repeat(mellomrom)}`);
}

type Beleg = { erfaring: string; sitat: string };

/** Bevisene som kan spores til et studentsvar i loggen og en erfaring som finnes. */
function belegFor(
  bevis: readonly Bevis[],
  erfaringer: readonly Erfaring[],
  logg: readonly LoggOppforing[],
): Beleg[] {
  return bevis.flatMap((b) => {
    const erfaring = erfaringer.find((e) => e.id === b.erfaringId);
    const sitat = hentSitat(logg, b);
    if (!erfaring || sitat === null || sitat.trim() === "") return [];
    return [{ erfaring: visningsnavn(erfaring.tittel), sitat }];
  });
}

function kravBlokk(
  nummer: number,
  krav: Krav,
  rad: BevistabellRad | undefined,
  erfaringer: readonly Erfaring[],
  logg: readonly LoggOppforing[],
): string {
  const linjer = [`${nummer}. ${innrykk(krav.tekst, 3)}`];
  const belegg = rad ? belegFor(rad.bevis, erfaringer, logg) : [];
  if (belegg.length > 0) {
    for (const b of belegg) linjer.push(`   - ${b.erfaring}: «${innrykk(b.sitat, 5)}»`);
  } else {
    linjer.push(`   ${IKKE_DEKKET}`);
    const forslag = rad?.refleksjonsforslag.trim();
    linjer.push(`   ${innrykk(forslag || STANDARD_REFLEKSJON, 3)}`);
  }
  return linjer.join("\n");
}

function erfaringBlokk(erfaring: Erfaring): string {
  return [
    visningsnavn(erfaring.tittel),
    `Rolle: ${erfaring.rolle.tekst}`,
    `Handling: ${erfaring.handling.tekst}`,
    `Resultat: ${erfaring.resultat.tekst}`,
  ].join("\n");
}

/**
 * Hele eksporten som ren tekst: først hvert krav med bevissitat eller
 * «Ikke dekket ennå» og et refleksjonsforslag, så oppsummeringen av de fangede
 * erfaringene med rettet tekst.
 */
export function lagEksport({ krav, bevistabell, erfaringer, logg }: Eksporttilstand): string {
  const kravListe = krav ?? [];
  const deler: string[] = [];

  const kravDel =
    kravListe.length === 0
      ? INGEN_KRAV
      : kravListe
          .map((k, i) =>
            kravBlokk(i + 1, k, bevistabell?.find((r) => r.kravId === k.id), erfaringer, logg),
          )
          .join("\n\n");
  deler.push(`${OVERSKRIFT_KRAV}\n\n${kravDel}`);

  const fangede = fangedeErfaringer({ erfaringer, logg });
  if (fangede.length > 0) {
    deler.push(`${OVERSKRIFT_ERFARINGER}\n\n${fangede.map(erfaringBlokk).join("\n\n")}`);
  }

  return `${deler.join("\n\n")}\n`;
}
