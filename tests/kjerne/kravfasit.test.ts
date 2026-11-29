import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { rensKrav } from "@/kjerne/krav";

import { lesFasit, matcherKrav, normalisert, sammenlignMedFasit } from "./fasit";

vi.mock("server-only", () => ({}));

const { DemoModell } = await import("@/server/modell/demo");

const fasit = lesFasit();
const riktig = { manglende: [], dobbelt: [], overskudd: [], tvetydige: [] };

/** Det lagrede kravsvaret slik ruten leverer det: `DemoModell`, så `rensKrav`. */
async function demoKrav() {
  const mappe = path.join(process.cwd(), "fixtures", "testsett-a", "demo");
  const svar = await new DemoModell({ mappe }).kall({
    steg: "krav",
    system: "",
    melding: "",
    antallSvar: 0,
  });
  return rensKrav(svar.krav);
}

describe("kravuttrekk mot fasit.json (SM-4)", () => {
  // Kjernetestene skal virke uten nøkkel og uten nettverk (NFR4).
  beforeEach(() => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-skal-ikke-brukes");
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("Kjernetester skal ikke bruke nettverk"))));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("fasiten har fem krav, K1–K5, og en liste med ikke_krav", () => {
    expect(fasit.antall_krav).toBe(5);
    expect(fasit.krav.map((k) => k.id)).toEqual(["K1", "K2", "K3", "K4", "K5"]);
    expect(fasit.ikke_krav.length).toBeGreaterThan(0);
  });

  it("demosvaret har nøyaktig fem krav, og K1–K5 matches én til én", async () => {
    const krav = await demoKrav();
    expect(krav).toHaveLength(fasit.antall_krav);
    expect(sammenlignMedFasit(krav, fasit)).toEqual(riktig);
  });

  it("hvert fasitkrav matches av det uttrukne kravet i samme rekkefølge", async () => {
    const krav = await demoKrav();
    fasit.krav.forEach((k, i) => expect(matcherKrav(krav[i].tekst, k), k.id).toBe(true));
  });

  it("ingen linje fra ikke_krav er et uttrukket krav", async () => {
    const uttrukket = (await demoKrav()).map((k) => normalisert(k.tekst));
    for (const linje of fasit.ikke_krav) expect(uttrukket).not.toContain(normalisert(linje));
  });

  it("kjøres uten at nettverk eller nøkkel brukes", async () => {
    await demoKrav();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("matcheren mot fasiten", () => {
  const kravListe = fasit.krav.map((k) => ({ tekst: k.krav }));

  it("fasitens egne kravtekster matcher seg selv, og bare seg selv", () => {
    expect(sammenlignMedFasit(kravListe, fasit)).toEqual(riktig);
  });

  it("ingen ikke_krav-linje matcher noe fasitkrav", () => {
    for (const linje of fasit.ikke_krav) {
      expect(fasit.krav.filter((k) => matcherKrav(linje, k)).map((k) => k.id), linje).toEqual([]);
    }
  });

  it("en omformulert, men saklig lik tekst matcher via nøkkelord", () => {
    const k3 = fasit.krav.find((k) => k.id === "K3")!;
    expect(matcherKrav("Du skriver og snakker GODT engelsk – muntlig  og skriftlig", k3)).toBe(true);
  });

  it("mangler et krav, meldes det", () => {
    const uten = kravListe.filter((_, i) => i !== 3);
    expect(sammenlignMedFasit(uten, fasit)).toEqual({ ...riktig, manglende: ["K4"] });
  });

  it("en ikke_krav-linje som krav meldes som overskudd", () => {
    const med = [...kravListe, { tekst: fasit.ikke_krav[0] }];
    expect(sammenlignMedFasit(med, fasit)).toEqual({ ...riktig, overskudd: [fasit.ikke_krav[0]] });
  });

  it("samme krav to ganger meldes som dobbelt", () => {
    const dobbelt = [...kravListe, { tekst: `${kravListe[0].tekst}, og mer` }];
    expect(sammenlignMedFasit(dobbelt, fasit).dobbelt).toEqual(["K1"]);
  });

  it("et krav slått sammen av to meldes som tvetydig", () => {
    const sammen = [{ tekst: `${kravListe[0].tekst}. ${kravListe[1].tekst}` }, ...kravListe.slice(2)];
    const r = sammenlignMedFasit(sammen, fasit);
    expect(r.tvetydige).toHaveLength(1);
  });
});
