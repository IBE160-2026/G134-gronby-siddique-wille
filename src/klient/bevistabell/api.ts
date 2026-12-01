import type { Okt } from "@/kjerne/okt";
import { BevisSvar, FeilSvar, type BevisForesporsel, type FeilKode } from "@/kjerne/skjema";

import type { Handling } from "@/klient/okt/reducer";

/**
 * Bygger forespørselen til `POST /api/bevis` uten å endre økten (AD-13).
 * `versjon` følger med, så et svar som kommer etter en nullstilling, kan
 * forkastes av reduceren (AD-14).
 */
export function lagBevisForesporsel(
  okt: Pick<Okt, "modus" | "versjon" | "krav" | "erfaringer" | "logg">,
): BevisForesporsel {
  if (okt.modus === null) throw new Error("Økten er ikke startet.");
  if (okt.krav === null) throw new Error("Kravene er ikke trukket ut.");
  return {
    modus: okt.modus,
    versjon: okt.versjon,
    krav: okt.krav,
    erfaringer: okt.erfaringer,
    logg: okt.logg,
  };
}

export type BevisResultat =
  | { ok: true; svar: BevisSvar }
  /** `nettverk`: kallet nådde ikke fram. `ukjent`: svaret hadde ukjent form. */
  | { ok: false; kode: FeilKode | "nettverk" | "ukjent" };

type Valg = { fetch?: typeof globalThis.fetch; signal?: AbortSignal };

/**
 * Sender forespørselen til `/api/bevis` og validerer svaret mot `BevisSvar`
 * (eller `FeilSvar` ved feil). Kaster aldri og prøver aldri på nytt; det gjør
 * bare «Prøv igjen» (AD-15).
 */
export async function hentBevistabell(
  foresporsel: BevisForesporsel,
  { fetch = globalThis.fetch, signal }: Valg = {},
): Promise<BevisResultat> {
  let respons: Response;
  try {
    respons = await fetch("/api/bevis", {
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
    const svar = BevisSvar.safeParse(data);
    return svar.success ? { ok: true, svar: svar.data } : { ok: false, kode: "ukjent" };
  }
  const feil = FeilSvar.safeParse(data);
  return { ok: false, kode: feil.success ? feil.data.feil.kode : "ukjent" };
}

/**
 * Ett bevis-kall uten UI: sender forespørselen og dispatcher ved suksess
 * `settBevistabell` med versjonen som ble sendt. `ok: true` betyr at svaret
 * ble dispatchet, ikke at det ble lagret: reduceren forkaster det hvis
 * versjonen er utdatert eller tabellen allerede finnes (AD-14). Avbrytes
 * kallet, dispatches ingenting og resultatet er `avbrutt`, også når `fetch`
 * avvises med `AbortError`. Ved feil endres ingenting.
 */
export async function sendBevis(
  foresporsel: BevisForesporsel,
  dispatch: (handling: Handling) => void,
  valg: Valg = {},
): Promise<{ ok: true } | { ok: false; kode: FeilKode | "nettverk" | "ukjent" | "avbrutt" }> {
  const resultat = await hentBevistabell(foresporsel, valg);
  if (valg.signal?.aborted) return { ok: false, kode: "avbrutt" };
  if (!resultat.ok) return resultat;
  dispatch({
    type: "settBevistabell",
    versjon: foresporsel.versjon,
    bevistabell: resultat.svar.bevistabell,
  });
  return { ok: true };
}
