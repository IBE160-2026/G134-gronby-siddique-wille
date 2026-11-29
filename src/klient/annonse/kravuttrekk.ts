import type { Modus, Okt } from "@/kjerne/okt";
import type { KravForesporsel } from "@/kjerne/skjema";

import { oktReducer, type Handling } from "@/klient/okt/reducer";

import { lagKravForesporsel, type KravResultat } from "./api";

/**
 * Kjernen i «Finn krav», uten UI og navigasjon. Lagrer annonsen
 * (`settAnnonse`), og sender `/api/krav` med økten slik reduceren gjør den,
 * bare når kravene ikke allerede er satt for uendret annonse. Ved `ok`
 * dispatches `settKrav` med versjonen etter `settAnnonse`, så reduceren
 * forkaster et svar som kommer etter at annonsen er endret igjen (AD-14).
 * Ved feil dispatches ingenting mer (story 2.6 viser feilen).
 */
export async function startKravuttrekk(
  okt: Okt,
  tekst: string,
  {
    dispatch,
    hentKrav,
  }: {
    dispatch: (handling: Handling) => void;
    hentKrav: (foresporsel: KravForesporsel) => Promise<KravResultat>;
  },
): Promise<void> {
  const handling: Handling = { type: "settAnnonse", tekst };
  const neste = oktReducer(okt, handling);
  dispatch(handling);
  if (neste.krav !== null) return;
  const foresporsel = lagKravForesporsel(neste);
  const resultat = await hentKrav(foresporsel);
  if (resultat.ok) dispatch({ type: "settKrav", versjon: foresporsel.versjon, krav: resultat.svar.krav });
}

/**
 * Annonseteksten «Finn krav» sender. I demomodus er annonsen låst til
 * testannonse A (AD-11), ellers er det studentens utkast.
 */
export function valgtAnnonse(modus: Modus | null, utkast: string, demoAnnonse: string): string {
  return modus === "demo" ? demoAnnonse : utkast;
}
