import { feilsvar } from "@/server/feil";
import { ModellFeil } from "@/server/modell/grensesnitt";
import { lesDemoManus } from "@/server/modell/demo";

// Kjøres alltid på forespørsel og caches aldri (AD-2).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Studentsvarene for demomodus (FR-9, AD-10). Klienten sender svar nummer `k`
 * (k = antall `svar` i loggen) med «Neste». Ingen modell kalles og ingenting
 * logges (AD-12).
 */
export async function GET(): Promise<Response> {
  try {
    return Response.json(await lesDemoManus(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ModellFeil) return feilsvar(error.kode);
    throw error;
  }
}
