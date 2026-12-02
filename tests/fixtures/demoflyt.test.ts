import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { kravrader, bevistabelltilstand } from "@/kjerne/bevistabell";
import { lagEksport } from "@/kjerne/eksport";
import { antallFangede } from "@/kjerne/fanget";
import { kravlistetilstand } from "@/kjerne/kravliste";
import { tomOkt, type Okt } from "@/kjerne/okt";
import { kanGaVidere } from "@/kjerne/regler";
import { BevisSvar, KravSvar, SamtaleSvar } from "@/kjerne/skjema";
import { lagKravForesporsel } from "@/klient/annonse/api";
import { valgtAnnonse } from "@/klient/annonse/kravuttrekk";
import { lagBevisForesporsel } from "@/klient/bevistabell/api";
import { oktReducer } from "@/klient/okt/reducer";
import { lagForesporsel } from "@/klient/samtale/api";
import { nesteManussvar } from "@/klient/samtale/demo";

import { lesDemoBevis, studentLogg } from "./testsett-a";

vi.mock("server-only", () => ({}));

/**
 * Story 5.1: hele demoflyten, fra «Prøv demomodus» til eksporten, uten nøkkel
 * og uten nettverk. Ekte ruter, ekte `DemoModell` mot `fixtures/testsett-a/demo/`
 * og ekte reducer. Det eneste som er byttet ut for klienten er `fetch`: hvert
 * kall går rett til rutefunksjonen, slik nettleseren ville nådd den.
 */
type Ruter = {
  samtale: typeof import("@/app/api/samtale/route");
  krav: typeof import("@/app/api/krav/route");
  bevis: typeof import("@/app/api/bevis/route");
  manus: typeof import("@/app/api/demo/manus/route");
};
let ruter: Ruter;
let demoAnnonse: string;

beforeAll(async () => {
  vi.resetModules();
  ruter = {
    samtale: await import("@/app/api/samtale/route"),
    krav: await import("@/app/api/krav/route"),
    bevis: await import("@/app/api/bevis/route"),
    manus: await import("@/app/api/demo/manus/route"),
  };
  const { lesDemoAnnonse } = await import("@/server/demoannonse");
  // CRLF fra en Windows-utsjekk skal ikke felle den ordrette sjekken.
  demoAnnonse = (await lesDemoAnnonse()).replace(/\r\n/g, "\n");
});

const nettverk = vi.fn(() => Promise.reject(new Error("Demo skal ikke bruke nettverk")));

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubGlobal("fetch", nettverk);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  nettverk.mockClear();
});
afterAll(() => vi.restoreAllMocks());

const post = (sti: string, kropp: unknown) =>
  new Request(`http://127.0.0.1${sti}`, { method: "POST", body: JSON.stringify(kropp) });

/** Trinn 1: «Prøv demomodus» på Start. */
const startDemo = (): Okt => oktReducer(tomOkt(), { type: "startOkt", modus: "demo" });

/** Trinn 2: ett kall til /api/samtale (åpningsspørsmålet eller ett «Neste»). */
async function samtaleTrinn(okt: Okt, tekst: string | null): Promise<Okt> {
  const { foresporsel, svar } = lagForesporsel(okt, tekst ?? undefined);
  const respons = await ruter.samtale.POST(post("/api/samtale", foresporsel));
  expect(respons.status).toBe(200);
  const kropp = SamtaleSvar.parse(await respons.json());
  return oktReducer(okt, { type: "mottaSamtaleSvar", versjon: foresporsel.versjon, svar, ...kropp });
}

/** Henter manuset slik klienten gjør, og spiller det av til «Gå videre» kommer. */
async function spillAvSamtalen(start: Okt): Promise<Okt> {
  const manusRespons = await ruter.manus.GET();
  expect(manusRespons.status).toBe(200);
  const { svar: manus } = (await manusRespons.json()) as { svar: string[] };

  let okt = await samtaleTrinn(start, null);
  for (let neste = nesteManussvar(manus, okt.logg); neste !== null; neste = nesteManussvar(manus, okt.logg)) {
    okt = await samtaleTrinn(okt, neste);
  }
  return okt;
}

/** Trinn 3: «Finn krav» på Annonse, og kravkallet som Krav-flaten sender. */
async function finnKrav(okt: Okt): Promise<Okt> {
  const tekst = valgtAnnonse(okt.modus, "", demoAnnonse);
  const medAnnonse = oktReducer(okt, { type: "settAnnonse", tekst });
  const foresporsel = lagKravForesporsel(medAnnonse);
  const respons = await ruter.krav.POST(post("/api/krav", foresporsel));
  expect(respons.status).toBe(200);
  const kropp = KravSvar.parse(await respons.json());
  return oktReducer(medAnnonse, { type: "settKrav", versjon: foresporsel.versjon, krav: kropp.krav });
}

/** Trinn 4: «Bygg bevistabell», kallet Bevistabell-flaten sender. */
async function byggBevistabell(okt: Okt): Promise<Okt> {
  const foresporsel = lagBevisForesporsel(okt);
  const respons = await ruter.bevis.POST(post("/api/bevis", foresporsel));
  expect(respons.status).toBe(200);
  const kropp = BevisSvar.parse(await respons.json());
  return oktReducer(okt, { type: "settBevistabell", versjon: foresporsel.versjon, bevistabell: kropp.bevistabell });
}

describe("hele demoflyten (story 5.1)", () => {
  it("samtale, annonse, krav, bevistabell og eksport henger sammen uten nøkkel og nettverk", async () => {
    // Samtale: «Neste» til manuset er spilt av.
    let okt = await spillAvSamtalen(startDemo());
    expect(antallFangede(okt)).toBe(3);
    expect(kanGaVidere(okt)).toBe(true); // «Neste» blir «Gå videre til oppsummering»
    expect(okt.logg.filter((o) => o.type === "svar")).toHaveLength(12);

    // Annonse og Krav: annonsen er låst til testannonse A.
    okt = await finnKrav(okt);
    expect(okt.annonse).toBe(demoAnnonse);
    expect(kravlistetilstand(okt)).toBe("liste");
    expect(okt.krav?.map((k) => k.id)).toEqual(["K1", "K2", "K3", "K4", "K5"]);

    // Bevistabell: tre dekket, to hull.
    expect(bevistabelltilstand(okt)).toBe("venter");
    okt = await byggBevistabell(okt);
    expect(bevistabelltilstand(okt)).toBe("tabell");
    const rader = kravrader(okt);
    expect(rader.map((r) => [r.kravId, r.status])).toEqual([
      ["K1", "dekket"],
      ["K2", "dekket"],
      ["K3", "dekket"],
      ["K4", "hull"],
      ["K5", "hull"],
    ]);

    // Eksport: sitatene er ordrette fra Mias svar, og hullene har refleksjonsforslag.
    const eksport = lagEksport(okt);
    for (const rad of rader) {
      if (rad.status !== "dekket") continue;
      for (const b of rad.bevis) expect(eksport).toContain(`«${b.sitat}»`);
    }
    expect(eksport.match(/Ikke dekket ennå\./g)).toHaveLength(2);
    expect(eksport).toContain("Tenk på: har du brukt regneark");

    // Ingenting av flyten brukte nettverket (AD-10).
    expect(nettverk).not.toHaveBeenCalled();
  });

  it("K5-fellen: det falske sitatet kommer verken i bevistabellen eller i eksporten (AD-6)", async () => {
    const falsk = lesDemoBevis().bevis.find((b) => b.kravId === "K5")!.sitat;
    // Modellsvaret inneholder det falske sitatet, og Mia har aldri skrevet det.
    expect(studentLogg().some((o) => o.tekst.includes(falsk))).toBe(false);

    let okt = await spillAvSamtalen(startDemo());
    okt = await finnKrav(okt);
    okt = await byggBevistabell(okt);

    const k5 = kravrader(okt).find((r) => r.kravId === "K5")!;
    expect(k5.status).toBe("hull");
    expect(JSON.stringify(okt.bevistabell)).not.toContain(falsk);
    expect(lagEksport(okt)).not.toContain(falsk);
    expect(lagEksport(okt)).not.toContain("reiseleder");
  });

  it("endret annonse etter bygget tabell tømmer krav og bevistabell, og eksporten viser ingen gamle krav (AD-14)", async () => {
    let okt = await spillAvSamtalen(startDemo());
    okt = await byggBevistabell(await finnKrav(okt));
    expect(okt.bevistabell).not.toBeNull();

    okt = oktReducer(okt, { type: "settAnnonse", tekst: demoAnnonse + "\nEn ekstra linje." });
    expect(okt.krav).toBeNull();
    expect(okt.bevistabell).toBeNull();
    expect(lagEksport(okt)).toContain("Ingen krav er funnet");
  });

  it("flyten gir samme resultat hver gang (lagrede svar)", async () => {
    const kjor = async () => lagEksport(await byggBevistabell(await finnKrav(await spillAvSamtalen(startDemo()))));
    expect(await kjor()).toBe(await kjor());
  });
});
