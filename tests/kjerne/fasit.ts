import { readFileSync } from "node:fs";
import path from "node:path";

/** Ett krav i `fixtures/testsett-a/fasit.json` (bare feltene kravuttrekket bruker). */
export type FasitKrav = {
  id: string;
  krav: string;
  nokkelord: string[];
  status: "dekket" | "hull";
  /** Svar-ID-er som er gode bevis. Minst én må brukes for et dekket krav. */
  bevis: string[];
  /** Grensetilfeller som kan stå i tillegg, men ikke alene. */
  tillatt_i_tillegg: string[];
  /** Svar-ID-er som ligner, men ikke dokumenterer kravet (SM-C1). */
  forbudte_bevis: string[];
};

export type Fasit = { antall_krav: number; krav: FasitKrav[]; ikke_krav: string[] };

/** Leser fasiten fra prosjektroten (cwd under vitest). */
export function lesFasit(): Fasit {
  const fil = path.join(process.cwd(), "fixtures", "testsett-a", "fasit.json");
  const fasit = JSON.parse(readFileSync(fil, "utf8")) as Fasit;
  if (!Array.isArray(fasit.krav) || !Array.isArray(fasit.ikke_krav)) {
    throw new Error("Ugyldig fasit: krav og ikke_krav må være lister");
  }
  if (fasit.antall_krav !== fasit.krav.length) {
    throw new Error("Ugyldig fasit: antall_krav stemmer ikke med antall krav");
  }
  for (const k of fasit.krav) {
    // Et tomt nøkkelord eller en tom liste ville matchet alt.
    if (k.nokkelord.length === 0 || k.nokkelord.some((o) => normalisert(o) === "")) {
      throw new Error(`Ugyldig fasit: ${k.id} mangler nøkkelord`);
    }
  }
  for (const k of fasit.krav) {
    if (k.status !== "dekket" && k.status !== "hull") throw new Error(`Ugyldig fasit: ${k.id} har ukjent status`);
    for (const felt of [k.bevis, k.tillatt_i_tillegg, k.forbudte_bevis]) {
      if (!Array.isArray(felt) || felt.some((id) => typeof id !== "string")) {
        throw new Error(`Ugyldig fasit: ${k.id} mangler bevislister`);
      }
    }
    if (k.status === "dekket" && k.bevis.length === 0) throw new Error(`Ugyldig fasit: ${k.id} er dekket uten bevis`);
    if (k.status === "hull" && k.bevis.length > 0) throw new Error(`Ugyldig fasit: ${k.id} er hull med bevis`);
    if ([...k.bevis, ...k.tillatt_i_tillegg].some((id) => k.forbudte_bevis.includes(id))) {
      throw new Error(`Ugyldig fasit: ${k.id} har bevis som også er forbudt`);
    }
  }
  return fasit;
}

/** Små bokstaver, NFC og samlede mellomrom, så formuleringsforskjeller ikke teller. */
export function normalisert(tekst: string): string {
  return tekst.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
}

const escapeRegExp = (tekst: string) => tekst.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Et krav matcher fasitkravet når alle `nokkelord` står i teksten. Et nøkkelord
 * må starte et ord («reiseliv» treffer «reiselivsbransjen», «lede» treffer ikke
 * «kjedelig»), så korte ord ikke treffer midt i andre ord.
 */
export function matcherKrav(tekst: string, fasitKrav: FasitKrav): boolean {
  const t = normalisert(tekst);
  return fasitKrav.nokkelord.every((ord) =>
    new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(normalisert(ord))}`, "u").test(t),
  );
}

export type Sammenligning = {
  /** Fasit-ID-er uten noe uttrukket krav. */
  manglende: string[];
  /** Fasit-ID-er som flere uttrukne krav matcher. */
  dobbelt: string[];
  /** Uttrukne krav som ikke matcher noe fasitkrav. */
  overskudd: string[];
  /** Uttrukne krav som matcher mer enn ett fasitkrav. */
  tvetydige: string[];
};

/** Sammenligner en kravliste med fasiten, én til én. Tomt overalt = riktig uttrekk. */
export function sammenlignMedFasit(
  uttrukket: readonly { tekst: string }[],
  fasit: Fasit,
): Sammenligning {
  const treff = new Map<string, number>(fasit.krav.map((k) => [k.id, 0]));
  const overskudd: string[] = [];
  const tvetydige: string[] = [];
  for (const { tekst } of uttrukket) {
    const ider = fasit.krav.filter((k) => matcherKrav(tekst, k)).map((k) => k.id);
    if (ider.length === 0) overskudd.push(tekst);
    if (ider.length > 1) tvetydige.push(tekst);
    for (const id of ider) treff.set(id, (treff.get(id) ?? 0) + 1);
  }
  return {
    manglende: [...treff].filter(([, n]) => n === 0).map(([id]) => id),
    dobbelt: [...treff].filter(([, n]) => n > 1).map(([id]) => id),
    overskudd,
    tvetydige,
  };
}

export type BevisSammenligning = {
  /** Krav som skal være dekket, men mangler bevis fra fasitens `bevis` (SM-5). */
  manglerBevis: string[];
  /** Krav som skal være hull, men har bevis, eller mangler fra tabellen. */
  skulleVaertHull: string[];
  /** Hull uten refleksjonsforslag (SM-6). */
  utenForslag: string[];
  /** `kravId/svarId` som er brukt som bevis, men står i `forbudte_bevis` (SM-C1). */
  forbudte: string[];
  /** `kravId/svarId` som verken står i `bevis` eller `tillatt_i_tillegg`. */
  feilkoblinger: string[];
  /** Tabellrader med ukjent `kravId`, eller flere rader for samme krav. */
  uventedeRader: string[];
};

/**
 * Sammenligner en bevistabell med fasiten, krav for krav (kravene i tabellen har
 * fasitens ID-er K1–K5). Tomt overalt = riktig tabell.
 */
export function sammenlignBevisMedFasit(
  tabell: readonly { kravId: string; bevis: readonly { svarId: string }[]; refleksjonsforslag: string }[],
  fasit: Fasit,
): BevisSammenligning {
  const r: BevisSammenligning = {
    manglerBevis: [],
    skulleVaertHull: [],
    utenForslag: [],
    forbudte: [],
    feilkoblinger: [],
    uventedeRader: [],
  };
  const ider = fasit.krav.map((k) => k.id);
  for (const [i, r2] of tabell.entries()) {
    if (!ider.includes(r2.kravId) || tabell.findIndex((x) => x.kravId === r2.kravId) !== i) {
      r.uventedeRader.push(r2.kravId);
    }
  }
  for (const k of fasit.krav) {
    const rad = tabell.find((x) => x.kravId === k.id);
    const brukt = [...new Set(rad?.bevis.map((b) => b.svarId) ?? [])];
    if (k.status === "dekket") {
      if (!brukt.some((id) => k.bevis.includes(id))) r.manglerBevis.push(k.id);
    } else {
      if (!rad || brukt.length > 0) r.skulleVaertHull.push(k.id);
      if (!rad || rad.refleksjonsforslag.trim() === "") r.utenForslag.push(k.id);
    }
    for (const id of brukt) {
      if (k.forbudte_bevis.includes(id)) r.forbudte.push(`${k.id}/${id}`);
      else if (k.status === "dekket" && !k.bevis.includes(id) && !k.tillatt_i_tillegg.includes(id)) r.feilkoblinger.push(`${k.id}/${id}`);
    }
  }
  return r;
}
