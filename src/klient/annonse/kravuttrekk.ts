import type { Modus } from "@/kjerne/okt";

/**
 * Annonseteksten «Finn krav» lagrer i økten. I demomodus er annonsen låst
 * til testannonse A (AD-11), ellers er det studentens utkast. Selve
 * kravkallet sendes av Krav-flaten (`sendKrav`), så en feil kan vises og
 * forsøkes på nytt der annonseteksten fortsatt ligger i økten (story 2.6).
 */
export function valgtAnnonse(modus: Modus | null, utkast: string, demoAnnonse: string): string {
  return modus === "demo" ? demoAnnonse : utkast;
}
