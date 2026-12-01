import { describe, expect, it } from "vitest";

import {
  OVERSKRIFT_BEVIS,
  OVERSKRIFT_INGEN_DEKKET,
  bevisoverskrift,
  bevistabelltilstand,
  flereBevisTekst,
  ingenDekket,
  kravrader,
  forslagEllerStandard,
  type Kravrad,
} from "@/kjerne/bevistabell";
import { tomOkt, type Okt } from "@/kjerne/okt";
import { STANDARD_REFLEKSJON } from "@/kjerne/regler";

import { erfaring, svar } from "./hjelpere";

const S1 = "I julehandelen var vi ofte to på kassa. Da tok jeg køen.";
const S2 = "Jeg fordelte oppgavene i gruppa og satte opp ukentlige møter.";

/** Posisjonene til `del` i `tekst`, som `verifiserSitat` ville gitt dem. */
function pos(tekst: string, del: string) {
  const start = tekst.indexOf(del);
  if (start === -1) throw new Error("del finnes ikke");
  return { start, slutt: start + del.length };
}

function okt(overstyr: Partial<Okt> = {}): Okt {
  return {
    ...tomOkt(),
    modus: "ekte",
    logg: [svar("S1", S1), svar("S2", S2)],
    erfaringer: [
      erfaring("E1", { tittel: "Butikkjobb" }),
      erfaring("E2", { tittel: "Gruppeoppgave" }),
    ],
    krav: [
      { id: "K1", tekst: "Kundekontakt" },
      { id: "K2", tekst: "Samarbeid" },
    ],
    bevistabell: [],
    ...overstyr,
  };
}

describe("bevistabelltilstand", () => {
  it("gir ingen-krav uten krav eller med tom kravliste", () => {
    expect(bevistabelltilstand({ krav: null, bevistabell: null })).toBe("ingen-krav");
    expect(bevistabelltilstand({ krav: [], bevistabell: null })).toBe("ingen-krav");
    expect(bevistabelltilstand({ krav: [], bevistabell: [] })).toBe("ingen-krav");
  });

  it("gir venter når kravene finnes og tabellen mangler", () => {
    expect(bevistabelltilstand({ krav: [{ id: "K1", tekst: "A" }], bevistabell: null })).toBe(
      "venter",
    );
  });

  it("gir tabell når tabellen er bygget", () => {
    expect(bevistabelltilstand({ krav: [{ id: "K1", tekst: "A" }], bevistabell: [] })).toBe(
      "tabell",
    );
  });
});

describe("kravrader", () => {
  it("er tom før bevistabellen finnes", () => {
    expect(kravrader(okt({ bevistabell: null }))).toEqual([]);
    expect(kravrader(okt({ krav: null }))).toEqual([]);
  });

  it("klipper sitatet ut av loggen med start/slutt og gir dekket", () => {
    const rader = kravrader(
      okt({
        bevistabell: [
          {
            kravId: "K1",
            bevis: [{ erfaringId: "E1", svarId: "S1", ...pos(S1, "Da tok jeg køen.") }],
            refleksjonsforslag: "",
          },
        ],
      }),
    );
    expect(rader[0]).toEqual({
      status: "dekket",
      kravId: "K1",
      kravtekst: "Kundekontakt",
      bevis: [
        { erfaringId: "E1", erfaringsnavn: "Butikkjobb", svarId: "S1", sitat: "Da tok jeg køen." },
      ],
      erfaringsnavn: ["Butikkjobb"],
    } satisfies Kravrad);
  });

  it("gir én rad per krav i øktens rekkefølge, og krav uten rad er hull", () => {
    const rader = kravrader(
      okt({
        bevistabell: [
          {
            kravId: "K2",
            bevis: [{ erfaringId: "E2", svarId: "S2", ...pos(S2, "Jeg fordelte oppgavene") }],
            refleksjonsforslag: "",
          },
        ],
      }),
    );
    expect(rader.map((r) => [r.kravId, r.status])).toEqual([
      ["K1", "hull"],
      ["K2", "dekket"],
    ]);
  });

  it("ignorerer rader for ukjente krav", () => {
    const rader = kravrader(
      okt({
        bevistabell: [
          {
            kravId: "K9",
            bevis: [{ erfaringId: "E1", svarId: "S1", ...pos(S1, "Da tok") }],
            refleksjonsforslag: "",
          },
        ],
      }),
    );
    expect(rader.map((r) => r.kravId)).toEqual(["K1", "K2"]);
    expect(rader.every((r) => r.status === "hull")).toBe(true);
  });

  it("gir hull med refleksjonsforslaget når kravet ikke har bevis", () => {
    const [k1] = kravrader(
      okt({ bevistabell: [{ kravId: "K1", bevis: [], refleksjonsforslag: "Tenk på: kassa?" }] }),
    );
    expect(k1).toEqual({
      status: "hull",
      kravId: "K1",
      kravtekst: "Kundekontakt",
      refleksjonsforslag: "Tenk på: kassa?",
    });
  });

  it("viser ikke bevis som ikke kan klippes ut, og kravet blir da hull (AD-6)", () => {
    const [k1] = kravrader(
      okt({
        bevistabell: [
          {
            kravId: "K1",
            bevis: [
              // Utenfor teksten, ukjent svar og tomt utsnitt.
              { erfaringId: "E1", svarId: "S1", start: 0, slutt: S1.length + 1 },
              { erfaringId: "E1", svarId: "S7", start: 0, slutt: 3 },
              { erfaringId: "E1", svarId: "S1", start: 4, slutt: 4 },
            ],
            refleksjonsforslag: "",
          },
        ],
      }),
    );
    expect(k1.status).toBe("hull");
  });

  it("viser ikke bevis fra en ukjent erfaring", () => {
    const [k1] = kravrader(
      okt({
        bevistabell: [
          {
            kravId: "K1",
            bevis: [{ erfaringId: "E9", svarId: "S1", ...pos(S1, "Da tok") }],
            refleksjonsforslag: "",
          },
        ],
      }),
    );
    expect(k1.status).toBe("hull");
  });

  it("klipper sitatet fra svar-oppføringen også når loggen har rettelser", () => {
    const [k1] = kravrader(
      okt({
        logg: [
          svar("S1", S1),
          { type: "rettelse", id: "R1", erfaringId: "E1", felt: "rolle", tekst: "Rettet" },
        ],
        bevistabell: [
          {
            kravId: "K1",
            bevis: [{ erfaringId: "E1", svarId: "S1", ...pos(S1, "Da tok") }],
            refleksjonsforslag: "",
          },
        ],
      }),
    );
    expect(k1.status === "dekket" && k1.bevis[0].sitat).toBe("Da tok");
  });

  it("samler unike erfaringsnavn i bevisenes rekkefølge", () => {
    const [k1] = kravrader(
      okt({
        bevistabell: [
          {
            kravId: "K1",
            bevis: [
              { erfaringId: "E2", svarId: "S2", ...pos(S2, "Jeg fordelte") },
              { erfaringId: "E1", svarId: "S1", ...pos(S1, "Da tok") },
              { erfaringId: "E2", svarId: "S2", ...pos(S2, "ukentlige møter") },
            ],
            refleksjonsforslag: "",
          },
        ],
      }),
    );
    expect(k1.status).toBe("dekket");
    if (k1.status !== "dekket") return;
    expect(k1.erfaringsnavn).toEqual(["Gruppeoppgave", "Butikkjobb"]);
    expect(k1.bevis.map((b) => b.sitat)).toEqual(["Jeg fordelte", "Da tok", "ukentlige møter"]);
  });

  it("bruker den rettede tittelen som erfaringsnavn", () => {
    const [k1] = kravrader(
      okt({
        erfaringer: [erfaring("E1", { tittel: "Kassemedarbeider", tittelRettetAvStudent: true })],
        bevistabell: [
          {
            kravId: "K1",
            bevis: [{ erfaringId: "E1", svarId: "S1", ...pos(S1, "Da tok") }],
            refleksjonsforslag: "",
          },
        ],
      }),
    );
    expect(k1.status === "dekket" && k1.erfaringsnavn).toEqual(["Kassemedarbeider"]);
  });
});

describe("forslagEllerStandard for hull (AD-7, SM-6, story 3.5)", () => {
  it("beholder modellens forslag, trimmet og ellers uendret", () => {
    expect(forslagEllerStandard("  Tenk på: regneark?\n")).toBe("Tenk på: regneark?");
    expect(forslagEllerStandard("Har du brukt Excel?")).toBe("Har du brukt Excel?");
  });

  it("gir STANDARD_REFLEKSJON når forslaget mangler, er tomt, bare mellomrom eller usynlige tegn", () => {
    for (const tekst of [undefined, "", "   ", "\n\t\u00a0", "\u200b", " \ufeff\u200d "]) {
      expect(forslagEllerStandard(tekst)).toBe(STANDARD_REFLEKSJON);
    }
  });

  it("kravrader setter inn STANDARD_REFLEKSJON for tomt forslag og for krav uten rad", () => {
    const rader = kravrader(
      okt({ bevistabell: [{ kravId: "K1", bevis: [], refleksjonsforslag: " " }] }),
    );
    expect(rader).toEqual([
      {
        status: "hull",
        kravId: "K1",
        kravtekst: "Kundekontakt",
        refleksjonsforslag: STANDARD_REFLEKSJON,
      },
      {
        status: "hull",
        kravId: "K2",
        kravtekst: "Samarbeid",
        refleksjonsforslag: STANDARD_REFLEKSJON,
      },
    ]);
  });

  it("et krav som blir hull etter sitatsjekken, får modellens forslag", () => {
    const [k1] = kravrader(
      okt({
        bevistabell: [
          {
            kravId: "K1",
            bevis: [{ erfaringId: "E1", svarId: "S9", start: 0, slutt: 3 }],
            refleksjonsforslag: "Tenk på: kø i kassa?",
          },
        ],
      }),
    );
    expect(k1).toMatchObject({ status: "hull", refleksjonsforslag: "Tenk på: kø i kassa?" });
  });

  it("ingen hull-rad har tomt forslag", () => {
    const rader = kravrader(
      okt({
        bevistabell: [
          { kravId: "K1", bevis: [], refleksjonsforslag: "" },
          { kravId: "K2", bevis: [], refleksjonsforslag: "Tenk på: gruppearbeid?" },
        ],
      }),
    );
    const hull = rader.filter((r) => r.status === "hull");
    expect(hull).toHaveLength(2);
    for (const rad of hull) expect(rad.refleksjonsforslag.trim()).not.toBe("");
  });
});

describe("flereBevisTekst", () => {
  it("gir «+N bevis til»", () => {
    expect(flereBevisTekst(1)).toBe("+1 bevis til");
    expect(flereBevisTekst(2)).toBe("+2 bevis til");
  });
});

describe("ingenDekket og bevisoverskrift (story 3.8)", () => {
  const hull = (kravId: string): Kravrad => ({
    status: "hull",
    kravId,
    kravtekst: "Krav",
    refleksjonsforslag: "Tenk på noe",
  });
  const dekket = (kravId: string): Kravrad => ({
    status: "dekket",
    kravId,
    kravtekst: "Krav",
    bevis: [{ erfaringId: "E1", erfaringsnavn: "Jobb", svarId: "S1", sitat: "ord" }],
    erfaringsnavn: ["Jobb"],
  });

  it("alle krav er hull: spesialoverskriften, uten negativ tone", () => {
    expect(ingenDekket([hull("K1"), hull("K2")])).toBe(true);
    expect(bevisoverskrift([hull("K1")])).toBe(OVERSKRIFT_INGEN_DEKKET);
    expect(OVERSKRIFT_INGEN_DEKKET).toBe(
      "Ingen av kravene er dekket ennå. Her er noe å tenke på.",
    );
  });

  it("minst ett dekket krav: vanlig overskrift", () => {
    expect(ingenDekket([hull("K1"), dekket("K2")])).toBe(false);
    expect(bevisoverskrift([dekket("K1"), hull("K2")])).toBe(OVERSKRIFT_BEVIS);
  });

  it("ingen rader (tabellen er ikke bygget, eller ingen krav): vanlig overskrift", () => {
    expect(ingenDekket([])).toBe(false);
    expect(bevisoverskrift([])).toBe(OVERSKRIFT_BEVIS);
  });
});
