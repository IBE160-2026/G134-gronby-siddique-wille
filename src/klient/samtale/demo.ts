import { DemoManusSvar, type LoggOppforing } from "@/kjerne/skjema";

/**
 * Henter manuset fra `GET /api/demo/manus`. Kaster aldri; alt som ikke er et
 * gyldig manus, gir `null` (AD-15).
 */
export async function hentManus({
  fetch = globalThis.fetch,
  signal,
}: { fetch?: typeof globalThis.fetch; signal?: AbortSignal } = {}): Promise<
  readonly string[] | null
> {
  try {
    const respons = await fetch("/api/demo/manus", { cache: "no-store", signal });
    if (!respons.ok) return null;
    const manus = DemoManusSvar.safeParse(await respons.json());
    return manus.success ? manus.data.svar : null;
  } catch {
    return null;
  }
}

/**
 * Neste manussvar: elementet med indeks lik antall `svar` i loggen, samme
 * telling som `DemoModell` bruker (AD-10). `null` når manuset er spilt av.
 */
export function nesteManussvar(
  manus: readonly string[],
  logg: readonly LoggOppforing[],
): string | null {
  const antall = logg.filter((o) => o.type === "svar").length;
  return antall < manus.length ? manus[antall] : null;
}

export type NesteDemosvar =
  | { ok: true; manus: readonly string[]; tekst: string | null }
  | { ok: false };

/**
 * Kjernen i «Neste»: bruker manuset hvis det er hentet, ellers henter det, og
 * gir neste manussvar fra loggen (`tekst: null` når manuset er spilt av). Gir
 * `{ ok: false }` når manuset ikke kan hentes. Kaster aldri.
 */
export async function hentNesteDemosvar({
  manus,
  logg,
  hent = hentManus,
  signal,
}: {
  manus: readonly string[] | null;
  logg: readonly LoggOppforing[];
  hent?: typeof hentManus;
  signal?: AbortSignal;
}): Promise<NesteDemosvar> {
  const brukt = manus ?? (await hent({ signal }));
  if (brukt === null) return { ok: false };
  return { ok: true, manus: brukt, tekst: nesteManussvar(brukt, logg) };
}
