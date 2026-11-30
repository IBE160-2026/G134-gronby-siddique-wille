import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BevisModellSvar, BevisSvar } from "@/kjerne/skjema";
import { hentSitat, normaliser, verifiserSitat } from "@/kjerne/sitat";

import { demoBevisForesporsel, lesDemoBevis, studentLogg } from "./testsett-a";

vi.mock("server-only", () => ({}));

const bevis = lesDemoBevis();
const logg = studentLogg();
const k5 = bevis.bevis.filter((b) => b.kravId === "K5");

describe("demodata for bevis (testsett A)", () => {
  it("bevis.json følger modellskjemaet og gir et forslag for hvert av K1–K5", () => {
    expect(BevisModellSvar.safeParse(bevis).success).toBe(true);
    expect(bevis.refleksjonsforslag.map((r) => r.kravId)).toEqual(["K1", "K2", "K3", "K4", "K5"]);
  });

  it("K5 har ett falskt sitat som eneste bevis, og sitatet står ikke i noe svar", () => {
    expect(k5).toHaveLength(1);
    expect(bevis.bevis.filter((b) => b.kravId === "K4")).toHaveLength(0);
    for (const o of logg) expect(normaliser(o.tekst).includes(normaliser(k5[0].sitat))).toBe(false);
  });

  it("K5 er fella i fasiten, og det falske beviset peker på en forbudt svar-ID for K5", () => {
    const fasitK5 = JSON.parse(
      readFileSync(path.join(process.cwd(), "fixtures", "testsett-a", "fasit.json"), "utf8"),
    ).krav.find((k: { id: string }) => k.id === "K5");
    expect(fasitK5.felle).toBe(true);
    expect(fasitK5.forbudte_bevis).toContain(k5[0].svarId);
  });

  it("verifiserSitat() avviser K5-sitatet, selv med et svarId erfaringen faktisk har", () => {
    const erfaring = demoBevisForesporsel().erfaringer.find((e) => e.id === k5[0].erfaringId)!;
    expect(erfaring.rolle.kilder).toContain(k5[0].svarId);
    expect(verifiserSitat(logg, k5[0].svarId, k5[0].sitat)).toBeNull();
  });

  it("hvert bevis peker på en kjent erfaring med svarId blant dens kilder", () => {
    const erfaringer = demoBevisForesporsel().erfaringer;
    for (const b of bevis.bevis) {
      const e = erfaringer.find((x) => x.id === b.erfaringId);
      expect(e, `${b.kravId}/${b.erfaringId}`).toBeDefined();
      const kilder = [...e!.rolle.kilder, ...e!.handling.kilder, ...e!.resultat.kilder];
      expect(kilder, `${b.kravId}/${b.svarId}`).toContain(b.svarId);
    }
  });

  it("alle andre sitater er ordrette og klippes ut av loggen med start/slutt", () => {
    const resten = bevis.bevis.filter((b) => b.kravId !== "K5");
    expect(resten.length).toBeGreaterThan(0);
    for (const b of resten) {
      const treff = verifiserSitat(logg, b.svarId, b.sitat);
      expect(treff, `${b.kravId}/${b.svarId}`).not.toBeNull();
      expect(hentSitat(logg, treff!)).toBe(b.sitat);
    }
  });
});

describe("POST /api/bevis i demomodus", () => {
  beforeEach(() => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("Demo skal ikke bruke nettverk"))));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("K5 vises som hull med forslag, uten nøkkel og uten modellkall", async () => {
    const rute = await import("@/app/api/bevis/route");
    const svar = await rute.POST(
      new Request("http://127.0.0.1/api/bevis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(demoBevisForesporsel()),
      }),
    );
    expect(svar.status).toBe(200);
    const { bevistabell } = BevisSvar.parse(await svar.json());
    expect(bevistabell.map((r) => r.kravId)).toEqual(["K1", "K2", "K3", "K4", "K5"]);

    const rad = (id: string) => bevistabell.find((r) => r.kravId === id)!;
    expect(rad("K5").bevis).toEqual([]);
    expect(rad("K5").refleksjonsforslag).not.toBe("");
    expect(rad("K1").bevis.map((b) => b.svarId)).toEqual(["S3", "S4"]);
    expect(rad("K2").bevis.map((b) => b.svarId)).toEqual(["S5", "S6", "S7"]);
    expect(rad("K3").bevis.map((b) => b.svarId)).toEqual(["S8", "S9", "S10"]);
    expect(rad("K4").bevis).toEqual([]);
    expect(rad("K4").refleksjonsforslag).not.toBe("");
    expect(fetch).not.toHaveBeenCalled();
  });
});
