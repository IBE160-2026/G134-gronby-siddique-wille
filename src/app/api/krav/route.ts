import { annonsetilstand } from "@/kjerne/annonse";
import { rensKrav } from "@/kjerne/krav";
import { KravForesporsel, KravModellSvar, KravSvar } from "@/kjerne/skjema";
import { feilsvar } from "@/server/feil";
import { ModellFeil } from "@/server/modell/grensesnitt";
import { velgModell } from "@/server/modell/velg";
import { lesPrompt } from "@/server/prompt";

// Kjøres alltid på forespørsel og caches aldri (AD-2).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Trekker kravene ut av stillingsannonsen (FR-4). Ruten husker ingenting,
 * prøver aldri på nytt og logger aldri tekst (AD-12, AD-15).
 *
 * 1. Forespørselen valideres mot `KravForesporsel` og `annonsetilstand`
 *    (AD-16) → ellers `ugyldig_foresporsel`.
 * 2. Modellen kalles med prompten fra `prompts/krav.md` (ikke i demo).
 * 3. Svaret valideres mot `KravModellSvar` → ellers `ugyldig_svar`.
 * 4. Listen ryddes (`rensKrav`) og valideres mot `KravSvar` → ellers
 *    `ugyldig_svar`. En tom liste er gyldig (AD-9).
 */
export async function POST(request: Request): Promise<Response> {
  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return feilsvar("ugyldig_foresporsel");
  }
  const tolket = KravForesporsel.safeParse(data);
  if (!tolket.success) return feilsvar("ugyldig_foresporsel");
  const { modus, annonse } = tolket.data;
  if (annonsetilstand(annonse) !== "ok") return feilsvar("ugyldig_foresporsel");

  let modellSvar: unknown;
  try {
    // Demo bruker lagrede svar og laster ingen prompt (AD-10).
    const system = modus === "demo" ? "" : await lesPrompt("krav");
    modellSvar = await velgModell(modus).kall({
      steg: "krav",
      system,
      melding: JSON.stringify({ annonse }),
      antallSvar: 0,
      signal: request.signal,
    });
  } catch (error) {
    if (error instanceof ModellFeil) return feilsvar(error.kode);
    throw error;
  }

  // Listen ryddes før grensene sjekkes, så duplikater og mellomrom i endene
  // ikke alene gir `ugyldig_svar`.
  const modell = KravModellSvar.safeParse(modellSvar);
  if (!modell.success) return feilsvar("ugyldig_svar");
  const svar = KravSvar.safeParse({ krav: rensKrav(modell.data.krav) });
  if (!svar.success) return feilsvar("ugyldig_svar");

  return Response.json(svar.data, {
    headers: { "Cache-Control": "no-store" },
  });
}
