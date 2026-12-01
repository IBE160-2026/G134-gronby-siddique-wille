import { byggBevistabell } from "@/kjerne/bevis";
import { BevisForesporsel, BevisModellSvar, BevisSvar } from "@/kjerne/skjema";
import { feilsvar } from "@/server/feil";
import { ModellFeil } from "@/server/modell/grensesnitt";
import { velgModell } from "@/server/modell/velg";
import { lesPrompt } from "@/server/prompt";

// Kjøres alltid på forespørsel og caches aldri (AD-2).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Kobler krav til erfaringer og bygger bevistabellen (FR-5, AD-6). Ruten
 * husker ingenting, prøver aldri på nytt og logger aldri tekst (AD-12, AD-15).
 *
 * 1. Forespørselen valideres mot `BevisForesporsel` → ellers `ugyldig_foresporsel`.
 *    En tom kravliste gir en tom tabell uten modellkall.
 * 2. Modellen kalles med prompten fra `prompts/bevis.md` (ikke i demo).
 * 3. Svaret valideres mot `BevisModellSvar` → ellers `ugyldig_svar`.
 * 4. Kjernen bygger tabellen (`byggBevistabell`): bare bevis med kjent krav og
 *    erfaring, `svarId` blant erfaringens `kilder` og ordrett sitat godtas.
 *    Tabellen valideres mot `BevisSvar` → ellers `ugyldig_svar`.
 */
export async function POST(request: Request): Promise<Response> {
  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return feilsvar("ugyldig_foresporsel");
  }
  const tolket = BevisForesporsel.safeParse(data);
  if (!tolket.success) return feilsvar("ugyldig_foresporsel");
  const { modus, krav, erfaringer, logg } = tolket.data;

  if (krav.length === 0) {
    return Response.json({ bevistabell: [] } satisfies BevisSvar, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  let modellSvar: unknown;
  try {
    // Demo bruker lagrede svar og laster ingen prompt (AD-10).
    const system = modus === "demo" ? "" : await lesPrompt("bevis");
    modellSvar = await velgModell(modus).kall({
      steg: "bevis",
      system,
      melding: JSON.stringify({ krav, erfaringer, logg }),
      antallSvar: logg.filter((o) => o.type === "svar").length,
      signal: request.signal,
    });
  } catch (error) {
    if (error instanceof ModellFeil) return feilsvar(error.kode);
    throw error;
  }

  const modell = BevisModellSvar.safeParse(modellSvar);
  if (!modell.success) return feilsvar("ugyldig_svar");
  const svar = BevisSvar.safeParse({
    bevistabell: byggBevistabell(modell.data, { krav, erfaringer, logg }),
  });
  if (!svar.success) return feilsvar("ugyldig_svar");

  return Response.json(svar.data, {
    headers: { "Cache-Control": "no-store" },
  });
}
