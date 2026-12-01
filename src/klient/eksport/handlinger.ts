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

/** Hvordan et kopiresultat vises: melding, og om det er en feil som skal markere teksten. */
export type Kopiutfall = { melding: string; feil: boolean };

export function kopiutfall(resultat: Kopiresultat): Kopiutfall {
  return resultat === "kopiert"
    ? { melding: KOPIERT, feil: false }
    : { melding: KOPIERING_FEILET, feil: true };
}

/**
 * Neste tekst i statusregionen. Er meldingen lik den forrige, endres den med
 * et hardt mellomrom, så skjermleseren kunngjør den på nytt.
 */
export function nesteStatus(forrige: string, melding: string): string {
  return forrige === melding ? `${melding}\u00a0` : melding;
}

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

/** Safari og eldre Firefox kan avbryte nedlastingen hvis adressen frigjøres for tidlig. */
export const FRIGJOR_ETTER_MS = 40_000;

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
 * frigjøres først etter `FRIGJOR_ETTER_MS`, så nedlastingen rekker å starte i alle
 * nettlesere.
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
  miljo.setTimeout(() => miljo.URL.revokeObjectURL(adresse), FRIGJOR_ETTER_MS);
}
