import type { Okt } from "@/kjerne/okt";
import { FeilSvar, KravSvar, type FeilKode, type KravForesporsel } from "@/kjerne/skjema";

import type { Handling } from "@/klient/okt/reducer";

/**
 * Bygger forespørselen til `POST /api/krav` uten å endre økten (AD-13).
 * `versjon` følger med, så et svar som kommer etter at annonsen er endret,
 * kan forkastes (AD-14).
 */
export function lagKravForesporsel(okt: Pick<Okt, "modus" | "versjon" | "annonse">): KravForesporsel {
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

type Valg = { fetch?: typeof globalThis.fetch; signal?: AbortSignal };

/**
 * Ett krav-kall uten UI: sender forespørselen og dispatcher ved suksess
 * `settKrav` med versjonen som ble sendt. `ok: true` betyr at svaret ble
 * dispatchet, ikke at det ble lagret: reduceren forkaster det hvis annonsen
 * er endret siden (AD-14). Avbrytes kallet, dispatches ingenting og
 * resultatet er `avbrutt`. Ved feil endres ingenting, så annonseteksten
 * bevares og «Prøv igjen» kan sende samme forespørsel på nytt.
 */
export async function sendKrav(
  foresporsel: KravForesporsel,
  dispatch: (handling: Handling) => void,
  valg: Valg = {},
): Promise<{ ok: true } | { ok: false; kode: FeilKode | "nettverk" | "ukjent" | "avbrutt" }> {
  const resultat = await hentKrav(foresporsel, valg);
  if (valg.signal?.aborted) return { ok: false, kode: "avbrutt" };
  if (!resultat.ok) return resultat;
  dispatch({ type: "settKrav", versjon: foresporsel.versjon, krav: resultat.svar.krav });
  return { ok: true };
}
