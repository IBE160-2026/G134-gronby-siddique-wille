import { describe, expect, it, vi } from "vitest";

import { tomOkt, type Okt } from "@/kjerne/okt";
import { MAKS_TEKST_TEGN } from "@/kjerne/regler";
import { FEILKODER, KravForesporsel } from "@/kjerne/skjema";
import { hentKrav, lagKravForesporsel } from "@/klient/annonse/api";
import { oktReducer } from "@/klient/okt/reducer";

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
