/**
 * Regler for Bevistabell-flaten (FR-5, FR-6, AD-6, AD-7, UX-DR11, UX-DR13).
 *
 * Kjernen utleder status (AD-7): et krav er *dekket* når det har minst ett
 * bevis som kan vises, ellers er det *hull*. Et bevis kan vises når sitatet
 * kan klippes ut av loggen med `start`/`slutt` (`hentSitat`) og erfaringen
 * finnes. Ingenting usporbart vises (AD-6). UI, eksport og tester skal bruke
 * den samme utledningen.
 */

import type { Okt } from "./okt";
import { STANDARD_REFLEKSJON } from "./regler";
import { hentSitat } from "./sitat";

type Bevisgrunnlag = Pick<Okt, "krav" | "bevistabell" | "erfaringer" | "logg">;

/**
 * - `ingen-krav`: kravene er ikke trukket ut, eller kravlisten er tom, så det
 *   finnes ingenting å koble.
 * - `venter`: kravene finnes, men bevistabellen er ikke bygget ennå.
 * - `tabell`: bevistabellen er bygget.
 */
export type Bevistabelltilstand = "ingen-krav" | "venter" | "tabell";

export function bevistabelltilstand(okt: Pick<Okt, "krav" | "bevistabell">): Bevistabelltilstand {
  if (okt.krav === null || okt.krav.length === 0) return "ingen-krav";
  return okt.bevistabell === null ? "venter" : "tabell";
}

/** Et bevis klart til visning. `sitat` er klippet ut av loggen, aldri modellens streng. */
export type VistBevis = {
  erfaringId: string;
  erfaringsnavn: string;
  svarId: string;
  sitat: string;
};

export type Kravrad =
  | {
      status: "dekket";
      kravId: string;
      kravtekst: string;
      /** Minst ett. Det første vises direkte, resten bak «+N bevis til». */
      bevis: [VistBevis, ...VistBevis[]];
      /** Unike erfaringsnavn i bevisenes rekkefølge, til «Fra: …». */
      erfaringsnavn: string[];
    }
  | {
      status: "hull";
      kravId: string;
      kravtekst: string;
      /** Aldri tom: `STANDARD_REFLEKSJON` når modellen ikke ga noe. */
      refleksjonsforslag: string;
    };

/** Usynlige tegn som `trim()` ikke fjerner (nullbredde-mellomrom, -skjøter og BOM). */
const USYNLIGE = /[\u200B-\u200D\u2060\uFEFF]/g;

/**
 * Forslaget for et hull (AD-7, SM-6): modellens tekst, trimmet, eller
 * `STANDARD_REFLEKSJON` når den mangler, er tom eller bare har mellomrom og
 * usynlige tegn. Et hull vises derfor aldri uten synlig forslag. Ruten
 * (`byggBevistabell`) trimmer også, men reserven settes her, så den gjelder
 * uansett hvor bevistabellen kommer fra. Modellens tekst omskrives ikke.
 */
export function forslagEllerStandard(fraModellen: string | undefined): string {
  const trimmet = fraModellen?.trim() ?? "";
  return trimmet.replace(USYNLIGE, "").trim() === "" ? STANDARD_REFLEKSJON : trimmet;
}

/**
 * Én rad per krav i øktens rekkefølge. Et krav som mangler i bevistabellen,
 * eller som bare har bevis som ikke kan vises, er et hull. Tom liste før
 * bevistabellen finnes.
 */
export function kravrader(okt: Bevisgrunnlag): Kravrad[] {
  if (okt.krav === null || okt.bevistabell === null) return [];

  const rader = new Map(okt.bevistabell.map((r) => [r.kravId, r]));
  const navn = new Map(okt.erfaringer.map((e) => [e.id, e.tittel]));

  return okt.krav.map((krav): Kravrad => {
    const rad = rader.get(krav.id);
    const bevis: VistBevis[] = [];
    for (const b of rad?.bevis ?? []) {
      const erfaringsnavn = navn.get(b.erfaringId);
      if (erfaringsnavn === undefined) continue;
      const sitat = hentSitat(okt.logg, b);
      if (sitat === null) continue;
      bevis.push({ erfaringId: b.erfaringId, erfaringsnavn, svarId: b.svarId, sitat });
    }

    const [forste, ...resten] = bevis;
    if (forste === undefined) {
      return {
        status: "hull",
        kravId: krav.id,
        kravtekst: krav.tekst,
        refleksjonsforslag: forslagEllerStandard(rad?.refleksjonsforslag),
      };
    }
    return {
      status: "dekket",
      kravId: krav.id,
      kravtekst: krav.tekst,
      bevis: [forste, ...resten],
      erfaringsnavn: [...new Set(bevis.map((b) => b.erfaringsnavn))],
    };
  });
}

/** Vanlig overskrift på Bevistabell (UX-DR11). */
export const OVERSKRIFT_BEVIS = "Dette har du å vise til";

/** Overskriften når alle krav er hull, uten negativ tone (UX-DR18, story 3.8). */
export const OVERSKRIFT_INGEN_DEKKET = "Ingen av kravene er dekket ennå. Her er noe å tenke på.";

/** Sant når det finnes krav og alle er hull. Tom liste regnes ikke som «ingen dekket». */
export function ingenDekket(rader: readonly Kravrad[]): boolean {
  return rader.length > 0 && rader.every((r) => r.status === "hull");
}

/** Overskriften på Bevistabell ut fra radene. */
export function bevisoverskrift(rader: readonly Kravrad[]): string {
  return ingenDekket(rader) ? OVERSKRIFT_INGEN_DEKKET : OVERSKRIFT_BEVIS;
}

/** Teksten mens bevistabellen bygges, ordrett fra EXPERIENCE.md. */
export const KOBLER_KRAV = "Kobler krav til erfaringene dine …";

/** Merkene skiller dekket og hull med tekst, ikke bare farge (EXPERIENCE.md). */
export const DEKKET = "Dekket";
export const IKKE_DEKKET = "Ikke dekket ennå";

/**
 * Teksten når det ikke finnes krav å koble. Ikke fra EXPERIENCE.md, men
 * foreløpig ordlyd fra story 3.3 som UX kan endre.
 */
export const INGEN_KRAV_A_KOBLE =
  "Vi har ingen krav å koble til erfaringene dine ennå. Gå tilbake til Krav.";

/** «+N bevis til» for bevisene etter det første (UX-DR11). */
export function flereBevisTekst(antallTil: number): string {
  return `+${antallTil} bevis til`;
}
