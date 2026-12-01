import { describe, expect, it } from "vitest";

import {
  IKKE_DEKKET,
  INGEN_KRAV,
  OVERSKRIFT_ERFARINGER,
  OVERSKRIFT_KRAV,
  lagEksport,
  type Eksporttilstand,
} from "@/kjerne/eksport";
import { STANDARD_REFLEKSJON } from "@/kjerne/regler";
import { verifiserSitat } from "@/kjerne/sitat";
import type { BevistabellRad, LoggOppforing } from "@/kjerne/skjema";

import testsettA from "../../fixtures/testsett-a/student.json";
import { erfaring, felt, svar, tomErfaring } from "./hjelpere";

const tekst = "Vi var to på kassa i julehandelen, og jeg tok køen.";
const logg: LoggOppforing[] = [svar("S1", tekst)];

/** Bevis med posisjonene til `utdrag` i svaret `svarId`. */
function bevisFor(svarId: string, utdrag: string, erfaringId = "E1") {
  const treff = verifiserSitat(logg, svarId, utdrag);
  if (!treff) throw new Error("Utdraget finnes ikke i loggen");
  return { erfaringId, ...treff };
}

const rad = (kravId: string, overstyr: Partial<BevistabellRad> = {}): BevistabellRad => ({
  kravId,
  bevis: [],
  refleksjonsforslag: "",
  ...overstyr,
});

function tilstand(overstyr: Partial<Eksporttilstand> = {}): Eksporttilstand {
  return {
    krav: [{ id: "K1", tekst: "Erfaring med kundekontakt" }],
    bevistabell: [rad("K1", { bevis: [bevisFor("S1", "Vi var to på kassa i julehandelen")] })],
    erfaringer: [erfaring("E1", { tittel: "Butikkjobb" })],
    logg,
    ...overstyr,
  };
}

describe("lagEksport", () => {
  it("gir krav med bevissitat, og deretter oppsummeringen av erfaringene", () => {
    const ut = lagEksport(
      tilstand({
        erfaringer: [
          erfaring("E1", {
            tittel: "Butikkjobb",
            rolle: felt("Kasseansvarlig", ["S1"]),
            handling: felt("Tok køen", ["S1"]),
            resultat: felt("Færre klager", ["S1"]),
          }),
        ],
      }),
    );
    expect(ut).toBe(
      [
        OVERSKRIFT_KRAV,
        "",
        "1. Erfaring med kundekontakt",
        "   - Butikkjobb: «Vi var to på kassa i julehandelen»",
        "",
        OVERSKRIFT_ERFARINGER,
        "",
        "Butikkjobb",
        "Rolle: Kasseansvarlig",
        "Handling: Tok køen",
        "Resultat: Færre klager",
        "",
      ].join("\n"),
    );
  });

  it("viser «Ikke dekket ennå» og refleksjonsforslaget for et hull", () => {
    const ut = lagEksport(
      tilstand({
        bevistabell: [rad("K1", { refleksjonsforslag: "Tenk på: har du brukt regneark?" })],
      }),
    );
    expect(ut).toContain(`   ${IKKE_DEKKET}\n   Tenk på: har du brukt regneark?`);
    expect(ut).not.toContain("«");
  });

  it("bruker STANDARD_REFLEKSJON når forslaget mangler, er tomt eller bare mellomrom", () => {
    for (const forslag of ["", "   ", "\n\t"]) {
      const ut = lagEksport(tilstand({ bevistabell: [rad("K1", { refleksjonsforslag: forslag })] }));
      expect(ut).toContain(`   ${IKKE_DEKKET}\n   ${STANDARD_REFLEKSJON}`);
    }
  });

  it("et krav uten rad i bevistabellen er et hull, og uten bevistabell er alle hull", () => {
    expect(lagEksport(tilstand({ bevistabell: [] }))).toContain(IKKE_DEKKET);
    const ut = lagEksport(tilstand({ bevistabell: null }));
    expect(ut).toContain(IKKE_DEKKET);
    expect(ut).toContain(STANDARD_REFLEKSJON);
  });

  it("sitatet hentes fra loggen, ikke fra den rettede teksten (AD-8)", () => {
    const rettet = erfaring("E1", {
      tittel: "Butikkjobb",
      rolle: felt("Jeg hadde ansvar for kassa", ["S1"], true),
    });
    const ut = lagEksport(tilstand({ erfaringer: [rettet] }));
    expect(ut).toContain("«Vi var to på kassa i julehandelen»");
    // Den rettede teksten står bare i oppsummeringen av erfaringen.
    expect(ut).toContain("Rolle: Jeg hadde ansvar for kassa");
    expect(ut.indexOf("Rolle: Jeg hadde ansvar for kassa")).toBeGreaterThan(
      ut.indexOf(OVERSKRIFT_ERFARINGER),
    );
  });

  it("tar bare med bevis som kan spores til et studentsvar i loggen", () => {
    const sporsmalMedSammeId: LoggOppforing = { type: "sporsmal", id: "A1", tekst: "x", gjelder: null };
    const ugyldige = [
      { erfaringId: "E1", svarId: "S99", start: 0, slutt: 5 }, // ukjent svar
      { erfaringId: "E1", svarId: "A1", start: 0, slutt: 1 }, // spørsmål, ikke svar
      { erfaringId: "E1", svarId: "S1", start: 0, slutt: 9999 }, // utenfor teksten
      { erfaringId: "E9", svarId: "S1", start: 0, slutt: 5 }, // slettet erfaring
    ];
    const ut = lagEksport(
      tilstand({
        logg: [...logg, sporsmalMedSammeId],
        bevistabell: [rad("K1", { bevis: ugyldige })],
      }),
    );
    expect(ut).toContain(IKKE_DEKKET);
    expect(ut).not.toContain("«");
  });

  it("et bevis som bare peker på mellomrom regnes ikke som sitat", () => {
    const ut = lagEksport(
      tilstand({
        logg: [svar("S1", "ja    nei")],
        bevistabell: [rad("K1", { bevis: [{ erfaringId: "E1", svarId: "S1", start: 2, slutt: 5 }] })],
      }),
    );
    expect(ut).toContain(IKKE_DEKKET);
    expect(ut).not.toContain("«");
  });

  it("viser alle gyldige bevis for et krav, hvert med navnet på erfaringen", () => {
    const ut = lagEksport(
      tilstand({
        erfaringer: [erfaring("E1", { tittel: "Butikkjobb" }), erfaring("E2", { tittel: "Frivillig" })],
        bevistabell: [
          rad("K1", {
            bevis: [bevisFor("S1", "Vi var to på kassa"), bevisFor("S1", "jeg tok køen", "E2")],
          }),
        ],
      }),
    );
    expect(ut).toContain("   - Butikkjobb: «Vi var to på kassa»");
    expect(ut).toContain("   - Frivillig: «jeg tok køen»");
  });

  it("flerlinjet tekst henger sammen med innrykk", () => {
    const flerlinjet: LoggOppforing[] = [svar("S1", "Første linje\nandre linje")];
    const ut = lagEksport(
      tilstand({
        logg: flerlinjet,
        krav: [{ id: "K1", tekst: "Krav på\nto linjer" }],
        bevistabell: [
          rad("K1", { bevis: [{ erfaringId: "E1", svarId: "S1", start: 0, slutt: 24 }] }),
        ],
      }),
    );
    expect(ut).toContain("1. Krav på\n   to linjer");
    expect(ut).toContain("«Første linje\n     andre linje»");
  });

  it("tar bare med fangede erfaringer i oppsummeringen, og gir tom tittel et navn", () => {
    const ut = lagEksport(
      tilstand({
        erfaringer: [erfaring("E1", { tittel: "  " }), tomErfaring("E2")],
      }),
    );
    expect(ut).toContain("Erfaring uten tittel\nRolle: rolle");
    expect(ut).not.toContain("Erfaring E2");
  });

  it("utelater oppsummeringen når ingen erfaring er fanget", () => {
    const ut = lagEksport(tilstand({ erfaringer: [tomErfaring("E1")] }));
    expect(ut).not.toContain(OVERSKRIFT_ERFARINGER);
  });

  it("uten krav står det at ingen krav er funnet", () => {
    expect(lagEksport(tilstand({ krav: [], bevistabell: [] }))).toContain(INGEN_KRAV);
    expect(lagEksport(tilstand({ krav: null, bevistabell: null }))).toContain(INGEN_KRAV);
  });

  it("er deterministisk og endrer ikke økten", () => {
    const t = tilstand();
    const kopi = structuredClone(t);
    expect(lagEksport(t)).toBe(lagEksport(t));
    expect(t).toEqual(kopi);
  });

  it("slutter med ett linjeskift og har ingen ID-er eller systeminterne referanser", () => {
    const ut = lagEksport(tilstand());
    expect(ut.endsWith("\n")).toBe(true);
    expect(ut.endsWith("\n\n")).toBe(false);
    expect(ut).not.toMatch(/\b[AEKRS]\d+\b/);
  });
});

describe("lagEksport mot testsett A", () => {
  const miaLogg: LoggOppforing[] = testsettA.samtale.flatMap((tur, i) => [
    { type: "sporsmal" as const, id: `A${i + 1}`, tekst: tur.sporsmal, gjelder: null },
    { type: "svar" as const, id: tur.id, tekst: tur.svar },
  ]);

  const k1 = "Erfaring med kundekontakt, gjerne i perioder med høyt tempo og tidspress";
  const k5 = "Erfaring fra reiselivsbransjen, for eksempel fra hotell, reisebyrå eller turoperatør";
  const utdrag = testsettA.samtale.find((t) => t.id === "S3")!.svar.slice(0, 60);
  const treff = verifiserSitat(miaLogg, "S3", utdrag);

  it("K1 får sitatet fra Mias svar S3, ordrett fra loggen", () => {
    expect(treff).not.toBeNull();
    const ut = lagEksport({
      krav: [{ id: "K1", tekst: k1 }],
      bevistabell: [rad("K1", { bevis: [{ erfaringId: "E1", ...treff! }] })],
      erfaringer: [erfaring("E1", { tittel: "Butikkjobb", rolle: felt("Kasse", ["S3"]) })],
      logg: miaLogg,
    });
    expect(ut).toContain(`«${utdrag}»`);
    expect(ut).not.toMatch(/\b[AEKRS]\d+\b/);
  });

  it("K5 er et hull: et bevis uten treff i loggen kommer ikke med (SM-C1)", () => {
    expect(verifiserSitat(miaLogg, "S1", "Jeg har jobbet på hotell i tre år")).toBeNull();
    const ut = lagEksport({
      krav: [{ id: "K5", tekst: k5 }],
      bevistabell: [rad("K5", { refleksjonsforslag: "" })],
      erfaringer: [erfaring("E1")],
      logg: miaLogg,
    });
    expect(ut).toContain(`   ${IKKE_DEKKET}\n   ${STANDARD_REFLEKSJON}`);
    expect(ut).not.toContain("«");
  });
});
