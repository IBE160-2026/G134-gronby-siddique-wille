import { describe, expect, it } from "vitest";

import { byggBevistabell, type BevisGrunnlag } from "@/kjerne/bevis";
import { hentSitat } from "@/kjerne/sitat";
import type { BevisModellSvar, Erfaring, Krav, LoggOppforing } from "@/kjerne/skjema";

import fasit from "../../fixtures/testsett-a/fasit.json";
import testsettA from "../../fixtures/testsett-a/student.json";
import { erfaring, felt, sporsmal, svar } from "./hjelpere";

const logg: LoggOppforing[] = [
  sporsmal("A1"),
  svar("S1", "Jeg jobbet i kassa."),
  sporsmal("A2", "E1"),
  svar("S3", "Jeg svarte kunder i lang kø i desember."),
  svar("S5", "Jeg lagde en plan for gruppa."),
  { type: "rettelse", id: "R1", erfaringId: "E1", felt: "handling", tekst: "Hjalp kunder i kø" },
];

const e1 = erfaring("E1", {
  rolle: felt("Kassemedarbeider", ["S1"]),
  handling: felt("Hjalp kunder", ["S3"]),
  resultat: felt("", []),
});

const grunnlag = (overstyr: Partial<BevisGrunnlag> = {}): BevisGrunnlag => ({
  krav: [
    { id: "K1", tekst: "Kundekontakt" },
    { id: "K2", tekst: "Ledelse" },
  ],
  erfaringer: [e1],
  logg,
  ...overstyr,
});

const modell = (
  bevis: BevisModellSvar["bevis"],
  refleksjonsforslag: BevisModellSvar["refleksjonsforslag"] = [],
): BevisModellSvar => ({ bevis, refleksjonsforslag });

const forslag = (overstyr: Partial<BevisModellSvar["bevis"][number]> = {}) => ({
  kravId: "K1",
  erfaringId: "E1",
  svarId: "S3",
  sitat: "kunder i lang kø",
  ...overstyr,
});

describe("byggBevistabell", () => {
  it("dekket: ordrett sitat fra et svar blant erfaringens kilder gir bevis med posisjoner", () => {
    const tabell = byggBevistabell(modell([forslag()]), grunnlag());
    expect(tabell[0]).toEqual({
      kravId: "K1",
      bevis: [{ erfaringId: "E1", svarId: "S3", start: 11, slutt: 27 }],
      refleksjonsforslag: "",
    });
    expect(hentSitat(logg, { svarId: "S3", start: 11, slutt: 27 })).toBe("kunder i lang kø");
  });

  it("lagrer aldri modellens streng, bare posisjonene", () => {
    const tabell = byggBevistabell(modell([forslag({ sitat: "  kunder  i lang\nkø " })]), grunnlag());
    expect(Object.keys(tabell[0].bevis[0]).sort()).toEqual(["erfaringId", "slutt", "start", "svarId"]);
    expect(hentSitat(logg, tabell[0].bevis[0])).toBe("kunder i lang kø");
  });

  it.each([
    ["ikke ordrett sitat", forslag({ sitat: "kundene i en lang kø" })],
    ["ukjent eller slettet erfaring", forslag({ erfaringId: "E9" })],
    ["svar som finnes, men ikke er blant erfaringens kilder", forslag({ svarId: "S5", sitat: "plan for gruppa" })],
    ["spørsmål-ID utenfor erfaringens kilder", forslag({ svarId: "A1", sitat: "spørsmål" })],
    ["rettelse-ID utenfor erfaringens kilder", forslag({ svarId: "R1", sitat: "Hjalp kunder" })],
    ["felt.tekst som sitat", forslag({ sitat: "Hjalp kunder" })],
  ])("forkaster %s, og kravet blir hull", (_navn, f) => {
    const tabell = byggBevistabell(modell([f]), grunnlag());
    expect(tabell[0]).toEqual({ kravId: "K1", bevis: [], refleksjonsforslag: "" });
  });

  it("godtar spørsmål- og rettelse-ID bare via verifiserSitat, selv om de står i kilder", () => {
    const e = erfaring("E1", { rolle: felt("x", ["A1", "R1"]) });
    const tabell = byggBevistabell(
      modell([forslag({ svarId: "A1", sitat: "spørsmål" }), forslag({ svarId: "R1", sitat: "Hjalp" })]),
      grunnlag({ erfaringer: [e] }),
    );
    expect(tabell[0].bevis).toEqual([]);
  });

  it.each(["rolle", "handling", "resultat"] as const)("bruker kilder fra feltet %s", (navn) => {
    const e = erfaring("E1", {
      rolle: felt("", []),
      handling: felt("", []),
      resultat: felt("", []),
      [navn]: felt("Plan", ["S5"]),
    });
    const tabell = byggBevistabell(
      modell([forslag({ svarId: "S5", sitat: "plan for gruppa" })]),
      grunnlag({ erfaringer: [e] }),
    );
    expect(tabell[0].bevis).toHaveLength(1);
  });

  it("ignorerer ukjente krav og gir én rad per krav i forespørselens rekkefølge", () => {
    const tabell = byggBevistabell(
      modell([forslag({ kravId: "K9" })], [{ kravId: "K9", tekst: "Tenk på: noe" }]),
      grunnlag({ krav: [{ id: "K2", tekst: "b" }, { id: "K1", tekst: "a" }] }),
    );
    expect(tabell.map((r) => r.kravId)).toEqual(["K2", "K1"]);
    expect(tabell.every((r) => r.bevis.length === 0 && r.refleksjonsforslag === "")).toBe(true);
  });

  it("tar like bevis med én gang per krav, men beholder ulike", () => {
    const tabell = byggBevistabell(
      modell([
        forslag(),
        forslag({ sitat: "kunder  i lang kø" }),
        forslag({ sitat: "desember" }),
        forslag({ kravId: "K2" }),
      ]),
      grunnlag(),
    );
    expect(tabell[0].bevis).toHaveLength(2);
    expect(tabell[1].bevis).toHaveLength(1);
  });

  it("beholder samme sitat fra to erfaringer som deler svaret, ett bevis per erfaring", () => {
    const e2 = erfaring("E2", {
      rolle: felt("", []),
      handling: felt("Kø", ["S3"]),
      resultat: felt("", []),
    });
    const tabell = byggBevistabell(
      modell([forslag(), forslag({ erfaringId: "E2" })]),
      grunnlag({ erfaringer: [e1, e2] }),
    );
    expect(tabell[0].bevis.map((b) => b.erfaringId)).toEqual(["E1", "E2"]);
  });

  it("refleksjonsforslag: første ikke-tomme, trimmede tekst, ellers tom streng", () => {
    const tabell = byggBevistabell(
      modell([], [
        { kravId: "K1", tekst: "   " },
        { kravId: "K1", tekst: "  Tenk på: kø?  " },
        { kravId: "K1", tekst: "Tenk på: annet" },
      ]),
      grunnlag(),
    );
    expect(tabell[0].refleksjonsforslag).toBe("Tenk på: kø?");
    expect(tabell[1].refleksjonsforslag).toBe("");
  });

  it("tom kravliste gir tom tabell", () => {
    expect(byggBevistabell(modell([forslag()]), grunnlag({ krav: [] }))).toEqual([]);
  });

  it("muterer ikke input", () => {
    const g = grunnlag();
    const m = modell([forslag()], [{ kravId: "K1", tekst: " x " }]);
    const kopi = structuredClone({ g, m });
    byggBevistabell(m, g);
    expect({ g, m }).toEqual(kopi);
  });
});

describe("testsett A", () => {
  const miaLogg: LoggOppforing[] = testsettA.samtale.flatMap((tur, i) => [
    { type: "sporsmal" as const, id: `A${i + 1}`, tekst: tur.sporsmal, gjelder: null },
    { type: "svar" as const, id: tur.id, tekst: tur.svar },
  ]);
  const miaErfaringer: Erfaring[] = testsettA.erfaringer.map((e) => ({
    id: e.id,
    tittel: e.tittel,
    tittelRettetAvStudent: false,
    rolle: { ...e.rolle, rettetAvStudent: false },
    handling: { ...e.handling, rettetAvStudent: false },
    resultat: { ...e.resultat, rettetAvStudent: false },
  }));
  const miaKrav: Krav[] = fasit.krav.map((k) => ({ id: k.id, tekst: k.krav }));
  const mia = { krav: miaKrav, erfaringer: miaErfaringer, logg: miaLogg };

  it("K1: ordrett sitat fra S3 godtas, omformulert sitat forkastes", () => {
    const ordrett = "Jeg står i kassa, svarer på spørsmål om størrelser og bytter";
    const tabell = byggBevistabell(
      modell(
        [
          { kravId: "K1", erfaringId: "E1", svarId: "S3", sitat: ordrett },
          {
            kravId: "K2",
            erfaringId: "E2",
            svarId: "S6",
            sitat: "Jeg laget en plan med frister og fordelte oppgavene",
          },
        ],
        [
          { kravId: "K1", tekst: "Tenk på: travle dager." },
          { kravId: "K2", tekst: "Tenk på: når du tok ansvar i en gruppe." },
        ],
      ),
      mia,
    );

    expect(tabell).toHaveLength(fasit.krav.length);
    const k1 = tabell.find((r) => r.kravId === "K1")!;
    expect(k1.bevis).toHaveLength(1);
    expect(k1.bevis[0]).toMatchObject({ erfaringId: "E1", svarId: "S3" });
    expect(hentSitat(miaLogg, k1.bevis[0])).toBe(ordrett);

    const k2 = tabell.find((r) => r.kravId === "K2")!;
    expect(k2.bevis).toEqual([]);
    expect(k2.refleksjonsforslag).toBe("Tenk på: når du tok ansvar i en gruppe.");
  });

  it("ordrett sitat koblet til en erfaring som ikke har svaret som kilde forkastes", () => {
    const s3 = testsettA.samtale.find((t) => t.id === "S3")!.svar.slice(0, 40);
    const tabell = byggBevistabell(
      modell([{ kravId: "K1", erfaringId: "E2", svarId: "S3", sitat: s3 }]),
      mia,
    );
    expect(tabell.find((r) => r.kravId === "K1")!.bevis).toEqual([]);
  });
});
