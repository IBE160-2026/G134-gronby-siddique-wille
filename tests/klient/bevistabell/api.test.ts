import { describe, expect, it, vi } from "vitest";

import { tomOkt, type Okt } from "@/kjerne/okt";
import { BevisForesporsel, FEILKODER } from "@/kjerne/skjema";
import { hentBevistabell, lagBevisForesporsel, sendBevis } from "@/klient/bevistabell/api";
import { oktReducer, type Handling } from "@/klient/okt/reducer";

import { erfaring, svar } from "../../kjerne/hjelpere";

function okt(): Okt {
  return {
    ...tomOkt(3),
    modus: "ekte",
    tellere: { A: 0, S: 1, R: 0, E: 1, K: 1 },
    logg: [svar("S1", "Jeg tok køen i kassa.")],
    erfaringer: [erfaring("E1")],
    krav: [{ id: "K1", tekst: "Kundekontakt" }],
  };
}

function falskFetch(svar: () => Response | Promise<Response>) {
  return vi.fn(async () => svar()) as unknown as typeof globalThis.fetch;
}

const gyldig = {
  bevistabell: [
    {
      kravId: "K1",
      bevis: [{ erfaringId: "E1", svarId: "S1", start: 4, slutt: 7 }],
      refleksjonsforslag: "",
    },
  ],
};

describe("lagBevisForesporsel", () => {
  it("tar med modus, versjon, krav, erfaringer og logg uten å endre økten", () => {
    const start = okt();
    const kopi = structuredClone(start);
    const foresporsel = lagBevisForesporsel(start);
    expect(foresporsel).toEqual({
      modus: "ekte",
      versjon: 3,
      krav: start.krav,
      erfaringer: start.erfaringer,
      logg: start.logg,
    });
    expect(start).toEqual(kopi);
    expect(BevisForesporsel.safeParse(foresporsel).success).toBe(true);
  });

  it("kaster når økten ikke er startet eller kravene mangler", () => {
    expect(() => lagBevisForesporsel({ ...okt(), modus: null })).toThrow();
    expect(() => lagBevisForesporsel({ ...okt(), krav: null })).toThrow();
  });
});

describe("hentBevistabell", () => {
  const foresporsel = lagBevisForesporsel(okt());

  it("sender POST til /api/bevis og gir gyldig svar", async () => {
    const fetch = falskFetch(() => Response.json(gyldig));
    expect(await hentBevistabell(foresporsel, { fetch })).toEqual({ ok: true, svar: gyldig });
    const [url, init] = vi.mocked(fetch).mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/bevis");
    expect(init.method).toBe("POST");
    expect(init.cache).toBe("no-store");
    expect(JSON.parse(init.body as string)).toEqual(foresporsel);
  });

  it.each(Object.entries(FEILKODER))(
    "feilkoden %s går videre",
    async (kode, { status, melding }) => {
      const fetch = falskFetch(() => Response.json({ feil: { kode, melding } }, { status }));
      expect(await hentBevistabell(foresporsel, { fetch })).toEqual({ ok: false, kode });
    },
  );

  it("nettverksfeil gir nettverk", async () => {
    const fetch = falskFetch(() => {
      throw new TypeError("fetch failed");
    });
    expect(await hentBevistabell(foresporsel, { fetch })).toEqual({ ok: false, kode: "nettverk" });
  });

  it.each([
    ["200 med feil form", () => Response.json({ bevistabell: "feil" })],
    [
      "200 med ugyldig kravId",
      () => Response.json({ bevistabell: [{ ...gyldig.bevistabell[0], kravId: "X1" }] }),
    ],
    ["500 uten JSON", () => new Response("Internal Server Error", { status: 500 })],
    ["500 med ukjent form", () => Response.json({ melding: "x" }, { status: 500 })],
  ])("%s gir ukjent", async (_, svar) => {
    expect(await hentBevistabell(foresporsel, { fetch: falskFetch(svar) })).toEqual({
      ok: false,
      kode: "ukjent",
    });
  });
});

describe("sendBevis", () => {
  /** Kjører dispatch mot den ekte reduceren og holder på økten. */
  function butikk(start: Okt) {
    const tilstand = { okt: start };
    const dispatch = (h: Handling) => {
      tilstand.okt = oktReducer(tilstand.okt, h);
    };
    return { tilstand, dispatch };
  }

  it("suksess lagrer bevistabellen med versjonen som ble sendt", async () => {
    const { tilstand, dispatch } = butikk(okt());
    const fetch = falskFetch(() => Response.json(gyldig));
    expect(await sendBevis(lagBevisForesporsel(tilstand.okt), dispatch, { fetch })).toEqual({
      ok: true,
    });
    expect(tilstand.okt.bevistabell).toEqual(gyldig.bevistabell);
  });

  it("feil lar økten stå", async () => {
    const start = okt();
    const { tilstand, dispatch } = butikk(start);
    const fetch = falskFetch(() =>
      Response.json({ feil: { kode: "modell_feil", melding: "m" } }, { status: 503 }),
    );
    expect(await sendBevis(lagBevisForesporsel(start), dispatch, { fetch })).toEqual({
      ok: false,
      kode: "modell_feil",
    });
    expect(tilstand.okt).toBe(start);
  });

  it("et svar som kommer etter en nullstilling, forkastes (AD-14)", async () => {
    const { tilstand, dispatch } = butikk(okt());
    const foresporsel = lagBevisForesporsel(tilstand.okt);
    const fetch = falskFetch(() => {
      // Studenten retter en erfaring mens kallet pågår.
      dispatch({ type: "leggTilRettelse", erfaringId: "E1", felt: "rolle", tekst: "Ny rolle" });
      return Response.json(gyldig);
    });
    expect(await sendBevis(foresporsel, dispatch, { fetch })).toEqual({ ok: true });
    expect(tilstand.okt.versjon).toBe(4);
    expect(tilstand.okt.bevistabell).toBeNull();
  });

  it("avbrutt kall dispatcher ingenting", async () => {
    const dispatch = vi.fn();
    const kontroller = new AbortController();
    const fetch = falskFetch(() => {
      kontroller.abort();
      return Response.json(gyldig);
    });
    expect(
      await sendBevis(lagBevisForesporsel(okt()), dispatch, { fetch, signal: kontroller.signal }),
    ).toEqual({ ok: false, kode: "avbrutt" });
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("avbrutt kall der fetch avvises med AbortError, gir avbrutt, ikke nettverk", async () => {
    const dispatch = vi.fn();
    const kontroller = new AbortController();
    const fetch = falskFetch(() => {
      kontroller.abort();
      throw new DOMException("Avbrutt", "AbortError");
    });
    expect(
      await sendBevis(lagBevisForesporsel(okt()), dispatch, { fetch, signal: kontroller.signal }),
    ).toEqual({ ok: false, kode: "avbrutt" });
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("ok betyr dispatchet: et dobbelt svar gir ok, men endrer ikke tabellen", async () => {
    const { tilstand, dispatch } = butikk(okt());
    const foresporsel = lagBevisForesporsel(tilstand.okt);
    await sendBevis(foresporsel, dispatch, { fetch: falskFetch(() => Response.json(gyldig)) });
    const forste = tilstand.okt;
    const fetch = falskFetch(() => Response.json({ bevistabell: [] }));
    expect(await sendBevis(foresporsel, dispatch, { fetch })).toEqual({ ok: true });
    expect(tilstand.okt).toBe(forste);
  });
});
