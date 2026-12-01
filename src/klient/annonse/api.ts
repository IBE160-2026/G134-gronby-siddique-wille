import type { Okt } from "@/kjerne/okt";
import { FeilSvar, KravSvar, type FeilKode, type KravForesporsel } from "@/kjerne/skjema";

/**
 * Bygger forespørselen til `POST /api/krav` uten å endre økten (AD-13).
 * `versjon` følger med, så et svar som kommer etter at annonsen er endret,
 * kan forkastes (AD-14).
 */
export function lagKravForesporsel(okt: Okt): KravForesporsel {
  if (okt.modus === null) throw new Error("Økten er ikke startet.");
  return { modus: okt.modus, versjon: okt.versjon, annonse: okt.annonse };
}

export type KravResultat =
  | { ok: true; svar: KravSvar }
  /** `nettverk`: kallet nådde ikke fram. `ukjent`: svaret hadde ukjent form. */
  | { ok: false; kode: FeilKode | "nettverk" | "ukjent" };

/**
 * Sender forespørselen til `/api/krav` og validerer svaret mot `KravSvar`
 * (eller `FeilSvar` ved feil). Kaster aldri og prøver aldri på nytt (AD-15).
 */
export async function hentKrav(
  foresporsel: KravForesporsel,
  { fetch = globalThis.fetch, signal }: { fetch?: typeof globalThis.fetch; signal?: AbortSignal } = {},
): Promise<KravResultat> {
  let respons: Response;
  try {
    respons = await fetch("/api/krav", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(foresporsel),
      cache: "no-store",
      signal,
    });
  } catch {
    return { ok: false, kode: "nettverk" };
  }

  let data: unknown;
  try {
    data = await respons.json();
  } catch {
    return { ok: false, kode: "ukjent" };
  }

  if (respons.ok) {
    const svar = KravSvar.safeParse(data);
    return svar.success ? { ok: true, svar: svar.data } : { ok: false, kode: "ukjent" };
  }
  const feil = FeilSvar.safeParse(data);
  return { ok: false, kode: feil.success ? feil.data.feil.kode : "ukjent" };
}
