/**
 * Bygger bevistabellen fra modellens forslag (FR-5, AD-6).
 *
 * Modellen foreslår koblinger, men kjernen avgjør. Et bevis godtas bare når
 * kravet og erfaringen finnes i forespørselen, `svarId` er blant erfaringens
 * `kilder`, og sitatet er en ordrett delstreng av svaret (`verifiserSitat`).
 * Godkjent bevis lagres med posisjonene fra treffet, aldri med modellens
 * streng. Funksjonen er ren og lik i begge moduser.
 */

import { verifiserSitat } from "./sitat";
import type {
  Bevis,
  BevisModellSvar,
  BevistabellRad,
  Erfaring,
  Krav,
  LoggOppforing,
} from "./skjema";

export type BevisGrunnlag = {
  krav: readonly Krav[];
  erfaringer: readonly Erfaring[];
  logg: readonly LoggOppforing[];
};

/** Alle `svar`-ID-ene erfaringen bygger på, fra `rolle`, `handling` og `resultat`. */
function kilderFor(erfaring: Erfaring): Set<string> {
  return new Set([
    ...erfaring.rolle.kilder,
    ...erfaring.handling.kilder,
    ...erfaring.resultat.kilder,
  ]);
}

const nokkel = (b: Bevis) => `${b.erfaringId}|${b.svarId}|${b.start}|${b.slutt}`;

/**
 * Én rad per krav i forespørselens rekkefølge, også krav uten bevis (hull).
 * Forslag for ukjente krav ignoreres. Like bevis tas med én gang per krav.
 * `refleksjonsforslag` er første ikke-tomme (trimmede) tekst for kravet,
 * ellers tom streng.
 */
export function byggBevistabell(
  modellSvar: BevisModellSvar,
  { krav, erfaringer, logg }: BevisGrunnlag,
): BevistabellRad[] {
  const kilder = new Map(erfaringer.map((e) => [e.id, kilderFor(e)]));

  const bevisPerKrav = new Map<string, Map<string, Bevis>>(
    krav.map((k) => [k.id, new Map()]),
  );
  for (const forslag of modellSvar.bevis) {
    const rad = bevisPerKrav.get(forslag.kravId);
    if (!rad) continue;
    if (!kilder.get(forslag.erfaringId)?.has(forslag.svarId)) continue;

    const treff = verifiserSitat(logg, forslag.svarId, forslag.sitat);
    if (!treff) continue;

    const bevis: Bevis = {
      erfaringId: forslag.erfaringId,
      svarId: treff.svarId,
      start: treff.start,
      slutt: treff.slutt,
    };
    const id = nokkel(bevis);
    if (!rad.has(id)) rad.set(id, bevis);
  }

  const forslag = new Map<string, string>();
  for (const { kravId, tekst } of modellSvar.refleksjonsforslag) {
    const trimmet = tekst.trim();
    if (trimmet !== "" && !forslag.has(kravId)) forslag.set(kravId, trimmet);
  }

  return krav.map((k) => ({
    kravId: k.id,
    bevis: [...(bevisPerKrav.get(k.id)?.values() ?? [])],
    refleksjonsforslag: forslag.get(k.id) ?? "",
  }));
}
