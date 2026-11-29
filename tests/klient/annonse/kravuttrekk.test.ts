import { describe, expect, it, vi } from "vitest";

import { tomOkt, type Okt } from "@/kjerne/okt";
import type { KravForesporsel } from "@/kjerne/skjema";
import type { KravResultat } from "@/klient/annonse/api";
import { startKravuttrekk, valgtAnnonse } from "@/klient/annonse/kravuttrekk";
import { oktReducer, type Handling } from "@/klient/okt/reducer";

const ANNONSE = "a".repeat(200);
const startet = (): Okt => ({ ...tomOkt(3), modus: "ekte" });
const svar = { krav: [{ tekst: "A" }, { tekst: "B" }] };

function falske(resultat: KravResultat) {
  const handlinger: Handling[] = [];
  const hentKrav = vi.fn<(f: KravForesporsel) => Promise<KravResultat>>(async () => resultat);
  return { handlinger, hentKrav, dispatch: (h: Handling) => void handlinger.push(h) };
}

describe("startKravuttrekk", () => {
  it("sender ny annonse med versjonen etter settAnnonse, og settKrav med den ved ok", async () => {
    const okt = startet();
    const forventet = oktReducer(okt, { type: "settAnnonse", tekst: ANNONSE }).versjon;
    expect(forventet).toBeGreaterThan(okt.versjon);
    const { handlinger, hentKrav, dispatch } = falske({ ok: true, svar });

    await startKravuttrekk(okt, ANNONSE, { dispatch, hentKrav });

    expect(hentKrav).toHaveBeenCalledTimes(1);
    expect(hentKrav.mock.calls[0][0]).toEqual({ modus: "ekte", versjon: forventet, annonse: ANNONSE });
    expect(handlinger).toEqual([
      { type: "settAnnonse", tekst: ANNONSE },
      { type: "settKrav", versjon: forventet, krav: svar.krav },
    ]);
  });

  it("ved feil dispatches bare settAnnonse", async () => {
    const { handlinger, hentKrav, dispatch } = falske({ ok: false, kode: "modell_feil" });
    await startKravuttrekk(startet(), ANNONSE, { dispatch, hentKrav });
    expect(hentKrav).toHaveBeenCalledTimes(1);
    expect(handlinger).toEqual([{ type: "settAnnonse", tekst: ANNONSE }]);
  });

  it("uendret annonse med krav satt: ingen nytt kall", async () => {
    const medAnnonse = oktReducer(startet(), { type: "settAnnonse", tekst: ANNONSE });
    const medKrav = oktReducer(medAnnonse, { type: "settKrav", versjon: medAnnonse.versjon, krav: [] });
    const { handlinger, hentKrav, dispatch } = falske({ ok: true, svar });
    await startKravuttrekk(medKrav, ANNONSE, { dispatch, hentKrav });
    expect(hentKrav).not.toHaveBeenCalled();
    expect(handlinger).toEqual([{ type: "settAnnonse", tekst: ANNONSE }]);
  });

  describe("med ekte reducer", () => {
    /** Kjører handlingene mot reduceren, eventuelt med en endring før svaret. */
    async function kjor(resultat: KravResultat, underveis?: Handling): Promise<Okt> {
      let okt = startet();
      const dispatch = (h: Handling) => {
        okt = oktReducer(okt, h);
      };
      await startKravuttrekk(okt, ANNONSE, {
        dispatch,
        hentKrav: async () => {
          if (underveis) dispatch(underveis);
          return resultat;
        },
      });
      return okt;
    }

    it("svaret gir K1…", async () => {
      expect((await kjor({ ok: true, svar })).krav).toEqual([
        { id: "K1", tekst: "A" },
        { id: "K2", tekst: "B" },
      ]);
    });

    it("tom liste gir okt.krav = []", async () => {
      expect((await kjor({ ok: true, svar: { krav: [] } })).krav).toEqual([]);
    });

    it("svar etter at annonsen er endret mens kallet pågikk, forkastes", async () => {
      const okt = await kjor({ ok: true, svar }, { type: "settAnnonse", tekst: ANNONSE + "b" });
      expect(okt.annonse).toBe(ANNONSE + "b");
      expect(okt.krav).toBeNull();
    });
  });
});

describe("valgtAnnonse", () => {
  it("demo: alltid testannonse A, uansett utkast", () => {
    expect(valgtAnnonse("demo", "min egen tekst", "TESTANNONSE")).toBe("TESTANNONSE");
  });

  it("ekte og ingen modus: studentens utkast", () => {
    expect(valgtAnnonse("ekte", "min egen tekst", "TESTANNONSE")).toBe("min egen tekst");
    expect(valgtAnnonse(null, "min egen tekst", "TESTANNONSE")).toBe("min egen tekst");
  });
});
