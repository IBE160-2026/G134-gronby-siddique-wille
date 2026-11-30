import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { hentSitat, verifiserSitat } from "@/kjerne/sitat";
import { BevisSvar, type BevistabellRad } from "@/kjerne/skjema";

import { demoBevisForesporsel, studentLogg } from "../fixtures/testsett-a";
import { lesFasit, sammenlignBevisMedFasit } from "./fasit";

vi.mock("server-only", () => ({}));

const fasit = lesFasit();
const riktig = {
  manglerBevis: [],
  skulleVaertHull: [],
  utenForslag: [],
  forbudte: [],
  feilkoblinger: [],
  uventedeRader: [],
};

/** Bevistabellen slik den leveres av den ekte ruten i demomodus (`POST /api/bevis`). */
async function demoTabell(): Promise<BevistabellRad[]> {
  const rute = await import("@/app/api/bevis/route");
  const svar = await rute.POST(
    new Request("http://127.0.0.1/api/bevis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(demoBevisForesporsel()),
    }),
  );
  expect(svar.status).toBe(200);
  return BevisSvar.parse(await svar.json()).bevistabell;
}

// Kjernetestene skal virke uten nøkkel og uten nettverk (NFR4), også når en
// nøkkel er satt i miljøet.
describe.each([
  ["uten ANTHROPIC_API_KEY", ""],
  ["med ANTHROPIC_API_KEY satt", "sk-ant-skal-ikke-brukes"],
])("bevistabell mot fasit.json (SM-5, SM-6, SM-C1), %s", (_navn, nokkel) => {
  beforeEach(() => {
    vi.stubEnv("ANTHROPIC_API_KEY", nokkel);
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("Kjernetester skal ikke bruke nettverk"))));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("tabellen har én rad per fasitkrav, i rekkefølge, og stemmer med fasiten", async () => {
    const tabell = await demoTabell();
    expect(tabell.map((r) => r.kravId)).toEqual(fasit.krav.map((k) => k.id));
    expect(sammenlignBevisMedFasit(tabell, fasit)).toEqual(riktig);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("SM-5: K1–K3 viser minst én svar-ID fra fasitens bevis", async () => {
    const tabell = await demoTabell();
    for (const k of fasit.krav.filter((x) => x.status === "dekket")) {
      const rad = tabell.find((r) => r.kravId === k.id);
      expect(rad, k.id).toBeDefined();
      const brukt = rad!.bevis.map((b) => b.svarId);
      expect(brukt.some((id) => k.bevis.includes(id)), k.id).toBe(true);
    }
  });

  it("SM-6: K4 og K5 er hull med ikke-tomt refleksjonsforslag", async () => {
    const tabell = await demoTabell();
    const hull = fasit.krav.filter((k) => k.status === "hull").map((k) => k.id);
    expect(hull).toEqual(["K4", "K5"]);
    for (const id of hull) {
      const rad = tabell.find((r) => r.kravId === id);
      expect(rad, id).toBeDefined();
      expect(rad!.bevis, id).toEqual([]);
      expect(rad!.refleksjonsforslag.trim(), id).not.toBe("");
    }
  });

  it("SM-C1: ingen forbudte svar-ID-er er brukt som bevis for sitt krav", async () => {
    const tabell = await demoTabell();
    for (const k of fasit.krav) {
      const rad = tabell.find((r) => r.kravId === k.id);
      expect(rad, k.id).toBeDefined();
      const brukt = rad!.bevis.map((b) => b.svarId);
      expect(brukt.filter((id) => k.forbudte_bevis.includes(id)), k.id).toEqual([]);
    }
  });

  it("hvert bevis har et ordrett sitat som kan klippes ut av loggen (AD-6)", async () => {
    const logg = studentLogg();
    for (const rad of await demoTabell()) {
      for (const b of rad.bevis) {
        const sitat = hentSitat(logg, b);
        expect(sitat, `${rad.kravId}/${b.svarId}`).not.toBeNull();
        expect(verifiserSitat(logg, b.svarId, sitat!), `${rad.kravId}/${b.svarId}`).toEqual({
          svarId: b.svarId,
          start: b.start,
          slutt: b.slutt,
        });
      }
    }
  });
});

describe("sammenlikneren mot fasiten", () => {
  const rad = (kravId: string, svarIder: string[], refleksjonsforslag = "Tenk på: noe."): BevistabellRad => ({
    kravId,
    bevis: svarIder.map((svarId) => ({ erfaringId: "E1", svarId, start: 0, slutt: 1 })),
    refleksjonsforslag,
  });
  const fasitTabell = () => fasit.krav.map((k) => rad(k.id, k.bevis.slice(0, 1)));

  it("fasitens egne bevis gir riktig tabell", () => {
    expect(sammenlignBevisMedFasit(fasitTabell(), fasit)).toEqual(riktig);
  });

  it("et dekket krav uten fasitbevis meldes (SM-5), også med bare tillatt tilleggsbevis", () => {
    const tabell = fasitTabell().map((r) => (r.kravId === "K1" ? rad("K1", ["S2"]) : r));
    expect(sammenlignBevisMedFasit(tabell, fasit)).toEqual({ ...riktig, manglerBevis: ["K1"] });
  });

  it("et hull med bevis, eller uten forslag, meldes (SM-6)", () => {
    const k4 = fasitTabell().map((r) => (r.kravId === "K4" ? rad("K4", ["S12"]) : r));
    expect(sammenlignBevisMedFasit(k4, fasit)).toMatchObject({ skulleVaertHull: ["K4"] });
    const k5 = fasitTabell().map((r) => (r.kravId === "K5" ? rad("K5", [], "  ") : r));
    expect(sammenlignBevisMedFasit(k5, fasit)).toEqual({ ...riktig, utenForslag: ["K5"] });
  });

  it("et krav som mangler i tabellen meldes som hull uten forslag", () => {
    const uten = fasitTabell().filter((r) => r.kravId !== "K5");
    expect(sammenlignBevisMedFasit(uten, fasit)).toEqual({
      ...riktig,
      skulleVaertHull: ["K5"],
      utenForslag: ["K5"],
    });
  });

  it("et forbudt bevis meldes som forbudt, ikke som feilkobling (SM-C1)", () => {
    const tabell = fasitTabell().map((r) => (r.kravId === "K4" ? rad("K4", ["S12"]) : r));
    const r = sammenlignBevisMedFasit(tabell, fasit);
    expect(r.forbudte).toEqual(["K4/S12"]);
    expect(r.feilkoblinger).toEqual([]);
  });

  it("en ukjent eller dobbel rad meldes som uventet", () => {
    const med = [...fasitTabell(), rad("K6", []), rad("K1", ["S3"])];
    expect(sammenlignBevisMedFasit(med, fasit)).toEqual({ ...riktig, uventedeRader: ["K6", "K1"] });
  });

  it("en svar-ID utenfor bevis og tillatt_i_tillegg meldes som feilkobling", () => {
    const tabell = fasitTabell().map((r) => (r.kravId === "K1" ? rad("K1", ["S3", "S11"]) : r));
    expect(sammenlignBevisMedFasit(tabell, fasit)).toEqual({ ...riktig, feilkoblinger: ["K1/S11"] });
  });
});

describe("lesFasit", () => {
  it("alle bevis-ID-er i fasiten finnes som svar i loggen", () => {
    const svarIder = studentLogg().filter((o) => o.type === "svar").map((o) => o.id);
    for (const k of fasit.krav) {
      for (const id of [...k.bevis, ...k.tillatt_i_tillegg, ...k.forbudte_bevis]) {
        expect(svarIder, `${k.id}/${id}`).toContain(id);
      }
    }
  });
});
