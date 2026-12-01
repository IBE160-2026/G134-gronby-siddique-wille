/**
 * Kopiering og nedlasting av eksporten (FR-8, UX-DR16, UX-DR18).
 *
 * Teksten kommer alltid ferdig fra `lagEksport` i kjernen. Funksjonene her
 * flytter den bare ut av nettleseren, uten å endre den. Utklippstavle og
 * dokument sendes inn, så alt kan testes uten DOM.
 */

export const KOPIERT = "Kopiert. Lim inn hvor du vil.";
export const KOPIERING_FEILET = "Kunne ikke kopiere. Marker teksten og kopier selv.";

export const TXT_TYPE = "text/plain;charset=utf-8";

export type Kopiresultat = "kopiert" | "feilet";
export type Utklippstavle = Pick<Clipboard, "writeText">;

/** To sifre, med null foran ved behov. */
const tosifret = (n: number) => String(n).padStart(2, "0");

/** `erfaringsgruven-eksport-ÅÅÅÅ-MM-DD.txt` etter lokal dato. */
export function eksportfilnavn(dato: Date): string {
  const dag = `${dato.getFullYear()}-${tosifret(dato.getMonth() + 1)}-${tosifret(dato.getDate())}`;
  return `erfaringsgruven-eksport-${dag}.txt`;
}

/** Filen som lastes ned: nøyaktig samme tekst som forhåndsvisningen. */
export function lagTxtFil(tekst: string): Blob {
  return new Blob([tekst], { type: TXT_TYPE });
}

/**
 * Legger teksten på utklippstavlen. Kaster aldri: mangler API-et (f.eks.
 * utenfor en sikker kontekst) eller avviser nettleseren, blir svaret `feilet`.
 */
export async function kopierTekst(
  tekst: string,
  utklippstavle: Utklippstavle | undefined = globalThis.navigator?.clipboard,
): Promise<Kopiresultat> {
  if (!utklippstavle || typeof utklippstavle.writeText !== "function") return "feilet";
  try {
    await utklippstavle.writeText(tekst);
    return "kopiert";
  } catch {
    return "feilet";
  }
}

export type Nedlastingsmiljo = {
  document: Pick<Document, "createElement" | "body">;
  URL: Pick<typeof URL, "createObjectURL" | "revokeObjectURL">;
  setTimeout: (handling: () => void, ms: number) => unknown;
};

const nettlesermiljo = (): Nedlastingsmiljo => ({
  document: globalThis.document,
  URL: globalThis.URL,
  setTimeout: (handling, ms) => globalThis.setTimeout(handling, ms),
});

/**
 * Laster ned teksten som en `.txt`-fil via en midlertidig lenke. Adressen
 * frigjøres etterpå, men ikke i samme tikk, så nedlastingen rekker å starte.
 */
export function lastNedTekst(
  tekst: string,
  filnavn: string,
  miljo: Nedlastingsmiljo = nettlesermiljo(),
): void {
  const adresse = miljo.URL.createObjectURL(lagTxtFil(tekst));
  const lenke = miljo.document.createElement("a");
  lenke.href = adresse;
  lenke.download = filnavn;
  lenke.hidden = true;
  miljo.document.body.append(lenke);
  lenke.click();
  lenke.remove();
  miljo.setTimeout(() => miljo.URL.revokeObjectURL(adresse), 0);
}
