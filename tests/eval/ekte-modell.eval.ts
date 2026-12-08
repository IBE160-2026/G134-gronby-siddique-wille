import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import { BevisSvar, KravSvar } from "@/kjerne/skjema";

import { lesFasit, sammenlignBevisMedFasit, sammenlignMedFasit } from "../kjerne/fasit";
import { studentErfaringer, studentLogg } from "../fixtures/testsett-a";

vi.mock("server-only", () => ({}));

// Valgfri suite (story 5.3, NFR4): kaller de ekte rutene med `modus: "ekte"` mot
// testsett A og måler SM-4, SM-5, SM-6 og SM-C1 med virkelige modellsvar.
// Uten nøkkel hoppes alt over. Kjør med: ANTHROPIC_API_KEY=... npm run eval
const harNokkel = (process.env.ANTHROPIC_API_KEY ?? "").trim() !== "";
const fasit = lesFasit();
const annonse = readFileSync(path.join(process.cwd(), "fixtures", "testsett-a", "annonse-a.md"), "utf8");

async function post(sti: string, rute: { POST: (r: Request) => Promise<Response> }, body: unknown) {
  const svar = await rute.POST(
    new Request(`http://127.0.0.1${sti}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
  expect(svar.status, `${sti} ga status ${svar.status}`).toBe(200);
  return svar.json();
}

describe.skipIf(!harNokkel)("evaluering mot ekte modell, testsett A", () => {
  it("SM-4: kravuttrekket finner alle fasitens krav, uten overskudd", async () => {
    const rute = await import("@/app/api/krav/route");
    const { krav } = KravSvar.parse(await post("/api/krav", rute, { modus: "ekte", versjon: 0, annonse }));
    const resultat = sammenlignMedFasit(krav, fasit);
    console.info("SM-4", resultat);
    expect(resultat.manglende, "krav modellen ikke fant").toEqual([]);
    expect(resultat.overskudd, "krav som ikke står i fasiten").toEqual([]);
  });

  describe("bevistabellen", () => {
    const tabell = async () => {
      const rute = await import("@/app/api/bevis/route");
      const svar = await post("/api/bevis", rute, {
        modus: "ekte",
        versjon: 0,
        krav: fasit.krav.map((k) => ({ id: k.id, tekst: k.krav })),
        erfaringer: studentErfaringer(),
        logg: studentLogg(),
      });
      return BevisSvar.parse(svar).bevistabell;
    };

    it("SM-5: dekkede krav viser til minst ett fasitbevis, uten feilkoblinger", async () => {
      const r = sammenlignBevisMedFasit(await tabell(), fasit);
      console.info("SM-5", r);
      expect(r.manglerBevis).toEqual([]);
      expect(r.feilkoblinger).toEqual([]);
    });

    it("SM-6: hull vises som hull, og alle hull har refleksjonsforslag", async () => {
      const r = sammenlignBevisMedFasit(await tabell(), fasit);
      console.info("SM-6", r);
      expect(r.skulleVaertHull).toEqual([]);
      expect(r.utenForslag).toEqual([]);
    });

    it("SM-C1: ingen forbudte bevis er brukt (K5-fellen)", async () => {
      const r = sammenlignBevisMedFasit(await tabell(), fasit);
      console.info("SM-C1", r);
      expect(r.forbudte).toEqual([]);
    });
  });
});
