/**
 * Regler for kravlisten fra modellen (FR-4).
 */

/**
 * Rydder kravlisten før den sendes til klienten: teksten trimmes, tomme krav
 * og eksakte duplikater (etter trim) fjernes, og rekkefølgen beholdes. En tom
 * liste er gyldig (AD-9).
 */
export function rensKrav(krav: readonly { tekst: string }[]): { tekst: string }[] {
  const sett = new Set<string>();
  const renset: { tekst: string }[] = [];
  for (const k of krav) {
    const tekst = k.tekst.trim();
    if (tekst === "" || sett.has(tekst)) continue;
    sett.add(tekst);
    renset.push({ tekst });
  }
  return renset;
}
