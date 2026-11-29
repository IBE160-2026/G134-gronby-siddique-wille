import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { antallFangede } from "@/kjerne/fanget";
import { tomOkt, type Okt } from "@/kjerne/okt";
import { SamtaleModellSvar, SamtaleSvar } from "@/kjerne/skjema";
import { oktReducer } from "@/klient/okt/reducer";
import { lagForesporsel } from "@/klient/samtale/api";
import { nesteManussvar } from "@/klient/samtale/demo";

vi.mock("server-only", () => ({}));

const testsett = path.join(process.cwd(), "fixtures", "testsett-a");
const les = (fil: string) => JSON.parse(readFileSync(path.join(testsett, fil), "utf8"));

type Student = {
  samtale: { id: string; sporsmal: string; svar: string }[];
  erfaringer: {
    id: string;
    tittel: string;
    rolle: { tekst: string; kilder: string[] };
    handling: { tekst: string; kilder: string[] };
    resultat: { tekst: string; kilder: string[] };
  }[];
};

const student: Student = les("student.json");
const samtale: unknown[] = les("demo/samtale.json");
const manus: { svar: string[] } = les("demo/manus.json");

describe("demodata for samtalen (testsett A)", () => {
  it("samtale.json har ett element per spørsmål og følger modellskjemaet", () => {
    expect(samtale).toHaveLength(student.samtale.length);
    for (const element of samtale) expect(SamtaleModellSvar.safeParse(element).success).toBe(true);
  });

  it("spørsmål k er spørsmålet til S{k+1} i student.json", () => {
    samtale.forEach((element, k) => {
      expect((element as SamtaleModellSvar).sporsmal.tekst).toBe(student.samtale[k].sporsmal);
    });
  });

  it("manuset er kortere enn samtale.json, så indeksen aldri går utenfor (AD-10)", () => {
    expect(manus.svar.length).toBeLessThan(samtale.length);
  });

  it("manus.json er svarene S1–S12 ordrett (S13 er «Ferdig»)", () => {
    expect(manus.svar).toEqual(student.samtale.slice(0, -1).map((s) => s.svar));
  });
});

describe("hele demoflyten gjennom /api/samtale og reduceren", () => {
  let POST: typeof import("@/app/api/samtale/route").POST;

  beforeAll(async () => {
    vi.resetModules();
    ({ POST } = await import("@/app/api/samtale/route"));
  });
  afterAll(() => vi.restoreAllMocks());

  async function ett(okt: Okt, tekst: string | null): Promise<Okt> {
    const { foresporsel, svar } = lagForesporsel(okt, tekst ?? undefined);
    const respons = await POST(
      new Request("http://localhost/api/samtale", { method: "POST", body: JSON.stringify(foresporsel) }),
    );
    expect(respons.status).toBe(200);
    const kropp = SamtaleSvar.parse(await respons.json());
    return oktReducer(okt, { type: "mottaSamtaleSvar", versjon: foresporsel.versjon, svar, ...kropp });
  }

  it("12 «Neste» gir S1–S12 i loggen og E1–E3 som i student.json", async () => {
    let okt: Okt = { ...tomOkt(), modus: "demo" };
    okt = await ett(okt, null);
    for (;;) {
      const tekst = nesteManussvar(manus.svar, okt.logg);
      if (tekst === null) break;
      okt = await ett(okt, tekst);
    }

    const svar = okt.logg.filter((o) => o.type === "svar");
    expect(svar.map((o) => o.id)).toEqual(student.samtale.slice(0, 12).map((s) => s.id));
    for (const s of svar) {
      expect(s.tekst).toBe(student.samtale.find((x) => x.id === s.id)?.svar);
    }
    // Alle 13 spørsmålene står i loggen, i rekkefølge, uten at noe er byttet ut.
    expect(okt.logg.filter((o) => o.type === "sporsmal").map((o) => o.tekst)).toEqual(
      student.samtale.map((s) => s.sporsmal),
    );

    expect(okt.erfaringer.map((e) => ({ ...e }))).toEqual(
      student.erfaringer.map((e) => ({
        id: e.id,
        tittel: e.tittel,
        tittelRettetAvStudent: false,
        rolle: { ...e.rolle, rettetAvStudent: false },
        handling: { ...e.handling, rettetAvStudent: false },
        resultat: { ...e.resultat, rettetAvStudent: false },
      })),
    );
    expect(antallFangede(okt)).toBe(3);
  });
});
