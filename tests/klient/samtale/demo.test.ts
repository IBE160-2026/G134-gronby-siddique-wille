import { describe, expect, it, vi } from "vitest";

import { hentManus, hentNesteDemosvar, nesteManussvar } from "@/klient/samtale/demo";

import { sporsmal, svar } from "../../kjerne/hjelpere";

const falskFetch = (respons: () => Response | Promise<Response>) =>
  vi.fn(async () => respons()) as unknown as typeof globalThis.fetch;

describe("nesteManussvar", () => {
  const manus = ["a", "b", "c"];

  it("velger elementet med indeks lik antall svar i loggen", () => {
    expect(nesteManussvar(manus, [sporsmal("A1")])).toBe("a");
    expect(nesteManussvar(manus, [sporsmal("A1"), svar("S1"), sporsmal("A2")])).toBe("b");
    expect(
      nesteManussvar(manus, [svar("S1"), svar("S2"), svar("S3"), sporsmal("A4")]),
    ).toBeNull();
  });

  it("teller bare svar, ikke spørsmål eller rettelser", () => {
    const logg = [
      sporsmal("A1"),
      svar("S1"),
      sporsmal("A2"),
      { type: "rettelse" as const, id: "R1", erfaringId: "E1", felt: "rolle" as const, tekst: "x" },
    ];
    expect(nesteManussvar(manus, logg)).toBe("b");
  });

  it("tomt manus gir null", () => {
    expect(nesteManussvar([], [])).toBeNull();
  });
});

describe("hentManus", () => {
  it("henter /api/demo/manus og gir svarene", async () => {
    const fetch = falskFetch(() => Response.json({ svar: ["a", "b"] }));
    expect(await hentManus({ fetch })).toEqual(["a", "b"]);
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe("/api/demo/manus");
  });

  it.each([
    ["feilstatus", () => Response.json({ feil: { kode: "ugyldig_svar", melding: "x" } }, { status: 502 })],
    ["feil form", () => Response.json({ svar: "a" })],
    ["ikke JSON", () => new Response("<html>", { status: 200 })],
  ])("%s gir null", async (_navn, respons) => {
    expect(await hentManus({ fetch: falskFetch(respons) })).toBeNull();
  });

  it("nettverksfeil gir null og kaster aldri", async () => {
    const fetch = vi.fn(async () => {
      throw new TypeError("nettverk");
    }) as unknown as typeof globalThis.fetch;
    expect(await hentManus({ fetch })).toBeNull();
  });
});

describe("hentNesteDemosvar", () => {
  const logg = [sporsmal("A1"), svar("S1"), sporsmal("A2")];

  it("henter manuset når det mangler og gir neste svar", async () => {
    const hent = vi.fn(async () => ["a", "b", "c"]);
    expect(await hentNesteDemosvar({ manus: null, logg, hent })).toEqual({
      ok: true,
      manus: ["a", "b", "c"],
      tekst: "b",
    });
    expect(hent).toHaveBeenCalledTimes(1);
  });

  it("henter ikke på nytt når manuset allerede er hentet", async () => {
    const hent = vi.fn(async () => null);
    const resultat = await hentNesteDemosvar({ manus: ["a", "b"], logg, hent });
    expect(resultat).toEqual({ ok: true, manus: ["a", "b"], tekst: "b" });
    expect(hent).not.toHaveBeenCalled();
  });

  it("gir tekst: null når manuset er spilt av", async () => {
    const resultat = await hentNesteDemosvar({ manus: ["a"], logg });
    expect(resultat).toEqual({ ok: true, manus: ["a"], tekst: null });
  });

  it("gir ok: false når manuset ikke kan hentes, og sender signalet videre", async () => {
    const signal = new AbortController().signal;
    const hent = vi.fn(async () => null);
    expect(await hentNesteDemosvar({ manus: null, logg, hent, signal })).toEqual({ ok: false });
    expect(hent).toHaveBeenCalledWith({ signal });
  });
});
