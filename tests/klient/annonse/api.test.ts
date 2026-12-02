import { describe, expect, it, vi } from "vitest";

import { tomOkt, type Okt } from "@/kjerne/okt";
import { MAKS_TEKST_TEGN } from "@/kjerne/regler";
import { FEILKODER, KravForesporsel } from "@/kjerne/skjema";
import { hentKrav, lagKravForesporsel, sendKrav } from "@/klient/annonse/api";
import { oktReducer, type Handling } from "@/klient/okt/reducer";

const startet = (): Okt => ({ ...tomOkt(), modus: "demo" });

describe("lagKravForesporsel", () => {
  it("tar med modus, versjon og annonse, og består KravForesporsel", () => {
    const okt: Okt = { ...startet(), versjon: 3, annonse: "Vi søker en utvikler." };
    const foresporsel = lagKravForesporsel(okt);
    expect(foresporsel).toEqual({ modus: "demo", versjon: 3, annonse: "Vi søker en utvikler." });
    expect(KravForesporsel.safeParse(foresporsel).success).toBe(true);
  });

  it("følger versjonen etter at en endret annonse er lagret (AD-14)", () => {
    const for_ = startet();
    const etter = oktReducer(for_, { type: "settAnnonse", tekst: "Ny annonse" });
    expect(lagKravForesporsel(etter).versjon).toBe(etter.versjon);
    expect(etter.versjon).toBeGreaterThan(for_.versjon);
  });

  it("endrer ikke økten", () => {
    const okt = { ...startet(), annonse: "x" };
    const kopi = structuredClone(okt);
    lagKravForesporsel(okt);
    expect(okt).toEqual(kopi);
  });

  it("kaster når økten ikke er startet", () => {
    expect(() => lagKravForesporsel(tomOkt())).toThrow("Økten er ikke startet.");
  });
});

function falskFetch(svar: () => Response | Promise<Response>) {
  return vi.fn(async () => svar()) as unknown as typeof globalThis.fetch;
}

describe("hentKrav", () => {
  const foresporsel = lagKravForesporsel({ ...startet(), versjon: 2, annonse: "a".repeat(200) });
  const gyldig = { krav: [{ tekst: "Erfaring med kundekontakt" }] };

  it("sender POST til /api/krav og gir gyldig svar", async () => {
    const fetch = falskFetch(() => Response.json(gyldig));
    expect(await hentKrav(foresporsel, { fetch })).toEqual({ ok: true, svar: gyldig });
    const [url, init] = vi.mocked(fetch).mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/krav");
    expect(init.method).toBe("POST");
    expect(init.cache).toBe("no-store");
    expect(JSON.parse(String(init.body))).toEqual(foresporsel);
  });

  it("sender signal videre", async () => {
    const fetch = falskFetch(() => Response.json(gyldig));
    const kontroller = new AbortController();
    await hentKrav(foresporsel, { fetch, signal: kontroller.signal });
    const [, init] = vi.mocked(fetch).mock.calls[0] as unknown as [string, RequestInit];
    expect(init.signal).toBe(kontroller.signal);
  });

  it("tom kravliste er et gyldig svar (AD-9)", async () => {
    const fetch = falskFetch(() => Response.json({ krav: [] }));
    expect(await hentKrav(foresporsel, { fetch })).toEqual({ ok: true, svar: { krav: [] } });
  });

  it.each(Object.entries(FEILKODER))("feilsvar %s gir koden", async (kode, { status, melding }) => {
    const fetch = falskFetch(() => Response.json({ feil: { kode, melding } }, { status }));
    expect(await hentKrav(foresporsel, { fetch })).toEqual({ ok: false, kode });
  });

  it("nettverksfeil gir nettverk", async () => {
    const fetch = falskFetch(() => {
      throw new TypeError("fetch failed");
    });
    expect(await hentKrav(foresporsel, { fetch })).toEqual({ ok: false, kode: "nettverk" });
  });

  it.each([
    ["200 med feil form", () => Response.json({ krav: "feil" })],
    ["200 over grensen", () => Response.json({ krav: [{ tekst: "x".repeat(MAKS_TEKST_TEGN + 1) }] })],
    ["200 uten JSON", () => new Response("ikke json")],
    ["500 uten JSON", () => new Response("Internal Server Error", { status: 500 })],
    ["500 med ukjent form", () => Response.json({ melding: "x" }, { status: 500 })],
  ])("%s gir ukjent", async (_navn, svar) => {
    expect(await hentKrav(foresporsel, { fetch: falskFetch(svar) })).toEqual({
      ok: false,
      kode: "ukjent",
    });
  });
});

describe("sendKrav (story 2.6)", () => {
  const ANNONSE = "a".repeat(200);
  const svar = { krav: [{ tekst: "A" }, { tekst: "B" }] };
  const json = (kropp: unknown, status = 200) =>
    vi.fn(async () => new Response(JSON.stringify(kropp), { status }));
  const feilSvar = { feil: { kode: "modell_feil" } };

  /** Økten etter «Finn krav»: annonsen lagret, krav ennå ikke satt. */
  const etterFinnKrav = () => oktReducer(startet(), { type: "settAnnonse", tekst: ANNONSE });

  it("ved ok dispatches settKrav med versjonen som ble sendt", async () => {
    const okt = etterFinnKrav();
    const handlinger: Handling[] = [];
    const resultat = await sendKrav(lagKravForesporsel(okt), (h) => void handlinger.push(h), {
      fetch: json(svar),
    });
    expect(resultat).toEqual({ ok: true });
    expect(handlinger).toEqual([{ type: "settKrav", versjon: okt.versjon, krav: svar.krav }]);
  });

  it("svaret gir K1, K2 i økten, og tom liste gir krav = []", async () => {
    for (const [kropp, forventet] of [
      [svar, ["K1", "K2"]],
      [{ krav: [] }, []],
    ] as const) {
      let okt = etterFinnKrav();
      await sendKrav(lagKravForesporsel(okt), (h) => void (okt = oktReducer(okt, h)), {
        fetch: json(kropp),
      });
      expect(okt.krav?.map((k) => k.id)).toEqual(forventet);
    }
  });

  it("ved feil dispatches ingenting, og annonseteksten bevares", async () => {
    for (const fetch of [
      json(feilSvar, 502),
      json(feilSvar, 503),
      json("ikke et svar", 200),
      vi.fn(async () => {
        throw new TypeError("offline");
      }),
    ]) {
      let okt = etterFinnKrav();
      const for_ = okt;
      const resultat = await sendKrav(lagKravForesporsel(okt), (h) => void (okt = oktReducer(okt, h)), {
        fetch,
      });
      expect(resultat.ok).toBe(false);
      expect(okt).toBe(for_);
      expect(okt.annonse).toBe(ANNONSE);
      expect(okt.krav).toBeNull();
    }
  });

  it("ny forespørsel etter feil («Prøv igjen») bruker samme annonse og versjon", async () => {
    const okt = etterFinnKrav();
    const foresporsel = lagKravForesporsel(okt);
    const handlinger: Handling[] = [];
    const dispatch = (h: Handling) => void handlinger.push(h);
    expect((await sendKrav(foresporsel, dispatch, { fetch: json(feilSvar, 503) })).ok).toBe(false);
    expect(await sendKrav(lagKravForesporsel(okt), dispatch, { fetch: json(svar) })).toEqual({
      ok: true,
    });
    expect(handlinger).toHaveLength(1);
    expect(lagKravForesporsel(okt)).toEqual(foresporsel);
  });

  it("avbrutt kall dispatcher ingenting og gir «avbrutt»", async () => {
    const kontroller = new AbortController();
    const okt = etterFinnKrav();
    const handlinger: Handling[] = [];
    const fetch = vi.fn(async () => {
      kontroller.abort();
      return new Response(JSON.stringify(svar));
    });
    const resultat = await sendKrav(lagKravForesporsel(okt), (h) => void handlinger.push(h), {
      fetch,
      signal: kontroller.signal,
    });
    expect(resultat).toEqual({ ok: false, kode: "avbrutt" });
    expect(handlinger).toEqual([]);
  });

  it("svar etter at annonsen er endret mens kallet pågikk, forkastes (AD-14)", async () => {
    let okt = etterFinnKrav();
    const fetch = vi.fn(async () => {
      okt = oktReducer(okt, { type: "settAnnonse", tekst: ANNONSE + "b" });
      return new Response(JSON.stringify(svar));
    });
    await sendKrav(lagKravForesporsel(okt), (h) => void (okt = oktReducer(okt, h)), { fetch });
    expect(okt.annonse).toBe(ANNONSE + "b");
    expect(okt.krav).toBeNull();
  });
});
