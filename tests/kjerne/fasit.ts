import { readFileSync } from "node:fs";
import path from "node:path";

/** Ett krav i `fixtures/testsett-a/fasit.json` (bare feltene kravuttrekket bruker). */
export type FasitKrav = {
  id: string;
  krav: string;
  nokkelord: string[];
  status: "dekket" | "hull";
};

export type Fasit = { antall_krav: number; krav: FasitKrav[]; ikke_krav: string[] };

/** Leser fasiten fra prosjektroten (cwd under vitest). */
export function lesFasit(): Fasit {
  const fil = path.join(process.cwd(), "fixtures", "testsett-a", "fasit.json");
  return JSON.parse(readFileSync(fil, "utf8")) as Fasit;
}

/** Små bokstaver, NFC og samlede mellomrom, så formuleringsforskjeller ikke teller. */
export function normalisert(tekst: string): string {
  return tekst.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Et krav matcher fasitkravet når alle `nokkelord` står i teksten. */
export function matcherKrav(tekst: string, fasitKrav: FasitKrav): boolean {
  const t = normalisert(tekst);
  return fasitKrav.nokkelord.every((ord) => t.includes(normalisert(ord)));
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
