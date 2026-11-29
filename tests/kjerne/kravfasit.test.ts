import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { KravSvar } from "@/kjerne/skjema";

import { lesFasit, matcherKrav, normalisert, sammenlignMedFasit } from "./fasit";

vi.mock("server-only", () => ({}));

const fasit = lesFasit();
const riktig = { manglende: [], dobbelt: [], overskudd: [], tvetydige: [] };

/**
 * Det lagrede kravsvaret slik det leveres av den ekte ruten i demomodus
 * (`POST /api/krav` → `DemoModell` → `rensKrav` → `KravSvar`), med testannonse A.
 */
async function demoKrav() {
  const annonse = readFileSync(
    path.join(process.cwd(), "fixtures", "testsett-a", "annonse-a.md"),
    "utf8",
  );
  const rute = await import("@/app/api/krav/route");
  const svar = await rute.POST(
    new Request("http://127.0.0.1/api/krav", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modus: "demo", versjon: 0, annonse }),
    }),
  );
  expect(svar.status).toBe(200);
  return KravSvar.parse(await svar.json()).krav;
}

// Kjernetestene skal virke uten nøkkel og uten nettverk (NFR4), også når en
// nøkkel er satt i miljøet.
describe.each([
  ["uten ANTHROPIC_API_KEY", ""],
  ["med ANTHROPIC_API_KEY satt", "sk-ant-skal-ikke-brukes"],
])("kravuttrekk mot fasit.json (SM-4), %s", (_navn, nokkel) => {
  beforeEach(() => {
    vi.stubEnv("ANTHROPIC_API_KEY", nokkel);
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("Kjernetester skal ikke bruke nettverk"))));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("demosvaret har nøyaktig fem krav, og K1–K5 matches én til én", async () => {
    const krav = await demoKrav();
    expect(krav).toHaveLength(fasit.antall_krav);
    expect(sammenlignMedFasit(krav, fasit)).toEqual(riktig);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("ingen linje fra ikke_krav er, eller står i, et uttrukket krav", async () => {
    const uttrukket = (await demoKrav()).map((k) => normalisert(k.tekst));
    for (const linje of fasit.ikke_krav.map(normalisert)) {
      for (const tekst of uttrukket) {
        expect(tekst.includes(linje) || linje.includes(tekst), `«${tekst}» ~ «${linje}»`).toBe(false);
      }
    }
  });
});

describe("fasiten", () => {
  it("har fem krav, K1–K5, og en liste med ikke_krav", () => {
    expect(fasit.antall_krav).toBe(5);
    expect(fasit.krav.map((k) => k.id)).toEqual(["K1", "K2", "K3", "K4", "K5"]);
    expect(fasit.ikke_krav.length).toBeGreaterThan(0);
  });
});

describe("matcheren mot fasiten", () => {
  const kravListe = fasit.krav.map((k) => ({ tekst: k.krav }));
  const k = (id: string) => fasit.krav.find((f) => f.id === id)!;

  it("fasitens egne kravtekster matcher seg selv, og bare seg selv", () => {
    expect(sammenlignMedFasit(kravListe, fasit)).toEqual(riktig);
  });

  it("ingen ikke_krav-linje matcher noe fasitkrav", () => {
    for (const linje of fasit.ikke_krav) {
      expect(fasit.krav.filter((f) => matcherKrav(linje, f)).map((f) => f.id), linje).toEqual([]);
    }
  });

  it("en omformulert, men saklig lik tekst matcher via nøkkelord", () => {
    expect(matcherKrav("Du skriver og snakker GODT engelsk – muntlig  og skriftlig", k("K3"))).toBe(true);
  });

  it("nøkkelord må starte et ord og treffer ikke midt i andre ord", () => {
    const lede = { ...k("K2"), nokkelord: ["lede"] };
    expect(matcherKrav("Du kan lede et team", lede)).toBe(true);
    expect(matcherKrav("Du er ikke kjedelig", lede)).toBe(false);
    expect(matcherKrav("Du har ledelseserfaring", lede)).toBe(true); // starter ordet
  });

  it("mangler et krav, meldes det", () => {
    const uten = kravListe.filter((_, i) => i !== 3);
    expect(sammenlignMedFasit(uten, fasit)).toEqual({ ...riktig, manglende: ["K4"] });
  });

  it("en tom liste melder alle fem som manglende", () => {
    expect(sammenlignMedFasit([], fasit).manglende).toEqual(["K1", "K2", "K3", "K4", "K5"]);
  });

  it("en ikke_krav-linje som krav meldes som overskudd", () => {
    const med = [...kravListe, { tekst: fasit.ikke_krav[0] }];
    expect(sammenlignMedFasit(med, fasit)).toEqual({ ...riktig, overskudd: [fasit.ikke_krav[0]] });
  });

  it("samme krav to ganger meldes som dobbelt, og bare det", () => {
    const dobbelt = [...kravListe, { tekst: kravListe[0].tekst }];
    expect(sammenlignMedFasit(dobbelt, fasit)).toEqual({ ...riktig, dobbelt: ["K1"] });
  });

  it("et krav slått sammen av to meldes som tvetydig, og telles for begge", () => {
    const sammen = `${kravListe[0].tekst}. ${kravListe[1].tekst}`;
    const r = sammenlignMedFasit([{ tekst: sammen }, ...kravListe.slice(2)], fasit);
    expect(r).toEqual({ ...riktig, tvetydige: [sammen] });
  });
});

describe("lesFasit", () => {
  it("avviser en fasit der et krav mangler nøkkelord", async () => {
    vi.resetModules();
    vi.doMock("node:fs", async (original) => ({
      ...(await original<typeof import("node:fs")>()),
      readFileSync: () =>
        JSON.stringify({
          antall_krav: 1,
          krav: [{ id: "K1", krav: "x", nokkelord: [], status: "hull" }],
          ikke_krav: [],
        }),
    }));
    const { lesFasit: les } = await import("./fasit");
    expect(() => les()).toThrow(/K1 mangler nøkkelord/);
    vi.doUnmock("node:fs");
  });
});
