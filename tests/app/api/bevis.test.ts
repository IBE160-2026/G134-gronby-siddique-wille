import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { MAKS_TEKST_TEGN } from "@/kjerne/regler";
import type { BevisForesporsel, Erfaring } from "@/kjerne/skjema";

vi.mock("server-only", () => ({}));

// Ekte modus testes med en falsk modell (eller den ekte velgeren uten nøkkel),
// demo med lagrede svar i en midlertidig mappe. Ingen nettverk.
type Kall = { steg: string; system: string; melding: string; antallSvar: number; signal?: AbortSignal };
let falskModell: { kall: (f: Kall) => Promise<unknown> } | undefined;
vi.mock("@/server/modell/velg", async (original) => {
  const ekte = await original<typeof import("@/server/modell/velg")>();
  return {
    velgModell: (...args: Parameters<typeof ekte.velgModell>) =>
      falskModell ?? ekte.velgModell(...args),
  };
});

let rot: string;
let demo: string;
let rute: typeof import("@/app/api/bevis/route");
let ModellFeil: typeof import("@/server/modell/grensesnitt").ModellFeil;

const PROMPT = "Bevisprompt for test";

beforeAll(async () => {
  rot = mkdtempSync(path.join(tmpdir(), "bevis-rute-"));
  demo = path.join(rot, "fixtures", "testsett-a", "demo");
  mkdirSync(demo, { recursive: true });
  mkdirSync(path.join(rot, "prompts"));
  writeFileSync(path.join(rot, "prompts", "bevis.md"), PROMPT);
  vi.spyOn(process, "cwd").mockReturnValue(rot);
  vi.resetModules();
  rute = await import("@/app/api/bevis/route");
  ({ ModellFeil } = await import("@/server/modell/grensesnitt"));
});

let konsoll: ReturnType<typeof vi.spyOn>[];
beforeEach(() => {
  konsoll = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
    vi.spyOn(console, m).mockImplementation(() => {}),
  );
});

afterEach(() => {
  // AD-12: ruten logger aldri.
  try {
    for (const spion of konsoll) expect(spion).not.toHaveBeenCalled();
  } finally {
    for (const spion of konsoll) spion.mockRestore();
    falskModell = undefined;
    vi.unstubAllEnvs();
  }
});

afterAll(() => {
  vi.restoreAllMocks();
  rmSync(rot, { recursive: true, force: true });
});

const S3 = "Jeg svarte kunder i lang kø i desember.";
const e1: Erfaring = {
  id: "E1",
  tittel: "Butikk",
  tittelRettetAvStudent: false,
  rolle: { tekst: "Kasse", kilder: ["S1"], rettetAvStudent: false },
  handling: { tekst: "Kunder", kilder: ["S3"], rettetAvStudent: false },
  resultat: { tekst: "", kilder: [], rettetAvStudent: false },
};

function foresporsel(overstyr: Partial<BevisForesporsel> = {}): BevisForesporsel {
  return {
    modus: "ekte",
    versjon: 3,
    krav: [
      { id: "K1", tekst: "Kundekontakt" },
      { id: "K2", tekst: "Ledelse" },
    ],
    erfaringer: [e1],
    logg: [
      { type: "sporsmal", id: "A1", tekst: "Hva gjorde du?", gjelder: null },
      { type: "svar", id: "S1", tekst: "Jeg jobbet i kassa." },
      { type: "svar", id: "S3", tekst: S3 },
      { type: "svar", id: "S5", tekst: "Jeg lagde en plan for gruppa." },
    ],
    ...overstyr,
  };
}

function post(body: unknown, init: RequestInit = {}): Request {
  return new Request("http://127.0.0.1/api/bevis", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
    ...init,
  });
}

function svarer(svar: unknown) {
  const kall: Kall[] = [];
  falskModell = {
    kall: async (f) => {
      kall.push(f);
      return svar;
    },
  };
  return kall;
}

async function forventFeil(svar: Response, status: number, kode: string) {
  expect(svar.status).toBe(status);
  expect(svar.headers.get("cache-control")).toBe("no-store");
  expect((await svar.json()).feil.kode).toBe(kode);
}

const godtBevis = { kravId: "K1", erfaringId: "E1", svarId: "S3", sitat: "kunder i lang kø" };
const forslag = [
  { kravId: "K1", tekst: "Tenk på: travle dager." },
  { kravId: "K2", tekst: "  Tenk på: når du tok ansvar.  " },
];

describe("POST /api/bevis", () => {
  it("kjører i Node og caches aldri (AD-2)", () => {
    expect(rute.runtime).toBe("nodejs");
    expect(rute.dynamic).toBe("force-dynamic");
  });

  it("ekte: sender prompt, { krav, erfaringer, logg } og request.signal, og returnerer verifisert tabell", async () => {
    const kall = svarer({ bevis: [godtBevis], refleksjonsforslag: forslag });
    const kontroller = new AbortController();
    const f = foresporsel();
    const svar = await rute.POST(post(f, { signal: kontroller.signal }));

    expect(svar.status).toBe(200);
    expect(svar.headers.get("cache-control")).toBe("no-store");
    const start = S3.indexOf("kunder i lang kø");
    expect(await svar.json()).toEqual({
      bevistabell: [
        {
          kravId: "K1",
          bevis: [{ erfaringId: "E1", svarId: "S3", start, slutt: start + "kunder i lang kø".length }],
          refleksjonsforslag: "Tenk på: travle dager.",
        },
        { kravId: "K2", bevis: [], refleksjonsforslag: "Tenk på: når du tok ansvar." },
      ],
    });
    expect(kall).toHaveLength(1);
    expect(kall[0].steg).toBe("bevis");
    expect(kall[0].system).toBe(PROMPT);
    expect(kall[0].antallSvar).toBe(3);
    expect(JSON.parse(kall[0].melding)).toEqual({ krav: f.krav, erfaringer: f.erfaringer, logg: f.logg });
    expect(kall[0].signal).toBeInstanceOf(AbortSignal);
    kontroller.abort();
    expect(kall[0].signal?.aborted).toBe(true);
  });

  it.each([
    ["ikke ordrett sitat", { ...godtBevis, sitat: "kundene i en lang kø" }],
    ["ukjent erfaring", { ...godtBevis, erfaringId: "E9" }],
    ["svar utenfor erfaringens kilder", { ...godtBevis, svarId: "S5", sitat: "plan for gruppa" }],
  ])("%s forkastes, og kravet blir hull", async (_navn, bevis) => {
    svarer({ bevis: [bevis], refleksjonsforslag: [] });
    const svar = await rute.POST(post(foresporsel()));
    expect(svar.status).toBe(200);
    const kropp = await svar.json();
    expect(kropp.bevistabell[0]).toEqual({ kravId: "K1", bevis: [], refleksjonsforslag: "" });
    expect(JSON.stringify(kropp)).not.toContain(bevis.sitat);
  });

  it.each([
    ["spørsmål", "A1", "Hva gjorde du"],
    ["rettelse", "R1", "Hjalp kunder"],
  ])("%s-ID som svarId forkastes; skjemaet tillater bare S-ID-er i kilder", async (_navn, id, sitat) => {
    const logg = [
      ...foresporsel().logg,
      { type: "rettelse" as const, id: "R1", erfaringId: "E1", felt: "handling" as const, tekst: "Hjalp kunder i kø" },
    ];
    svarer({ bevis: [{ ...godtBevis, svarId: id, sitat }], refleksjonsforslag: [] });
    const svar = await rute.POST(post(foresporsel({ logg })));
    expect(svar.status).toBe(200);
    expect((await svar.json()).bevistabell[0]).toEqual({ kravId: "K1", bevis: [], refleksjonsforslag: "" });

    // En ID som ikke er S… kan ikke stå i kilder, så den stoppes alltid av kilder-sjekken.
    const ugyldig = foresporsel({ erfaringer: [{ ...e1, rolle: { ...e1.rolle, kilder: [id] } }], logg });
    await forventFeil(await rute.POST(post(ugyldig)), 400, "ugyldig_foresporsel");
  });

  it("ukjent krav ignoreres", async () => {
    svarer({ bevis: [{ ...godtBevis, kravId: "K9" }], refleksjonsforslag: [] });
    const kropp = await (await rute.POST(post(foresporsel()))).json();
    expect(kropp.bevistabell.map((r: { kravId: string }) => r.kravId)).toEqual(["K1", "K2"]);
    expect(kropp.bevistabell[0].bevis).toEqual([]);
  });

  it("tom kravliste gir tom tabell uten modellkall", async () => {
    const kall = svarer({ bevis: [], refleksjonsforslag: [] });
    const svar = await rute.POST(post(foresporsel({ krav: [] })));
    expect(svar.status).toBe(200);
    expect(svar.headers.get("cache-control")).toBe("no-store");
    expect(await svar.json()).toEqual({ bevistabell: [] });
    expect(kall).toHaveLength(0);
  });

  it("demo: lagret bevissvar uten prompt, verifisert i kjernen", async () => {
    writeFileSync(
      path.join(demo, "bevis.json"),
      JSON.stringify({
        bevis: [godtBevis, { ...godtBevis, kravId: "K2", sitat: "falskt sitat" }],
        refleksjonsforslag: forslag,
      }),
    );
    const svar = await rute.POST(post(foresporsel({ modus: "demo" })));
    expect(svar.status).toBe(200);
    const kropp = await svar.json();
    expect(kropp.bevistabell[0].bevis).toHaveLength(1);
    expect(kropp.bevistabell[1].bevis).toEqual([]);
  });

  it("demo uten demodata gir ugyldig_svar", async () => {
    rmSync(path.join(demo, "bevis.json"), { force: true });
    await forventFeil(await rute.POST(post(foresporsel({ modus: "demo" }))), 502, "ugyldig_svar");
  });

  it("demo laster ingen prompt", async () => {
    const kall = svarer({ bevis: [], refleksjonsforslag: [] });
    await rute.POST(post(foresporsel({ modus: "demo" })));
    expect(kall[0].system).toBe("");
  });

  it.each(["modell_feil", "ugyldig_svar"] as const)("ModellFeil(%s) gir feilsvaret", async (kode) => {
    falskModell = {
      kall: async () => {
        throw new ModellFeil(kode);
      },
    };
    await forventFeil(await rute.POST(post(foresporsel())), kode === "modell_feil" ? 503 : 502, kode);
  });

  it("ekte uten nøkkel gir mangler_nokkel", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await forventFeil(await rute.POST(post(foresporsel())), 400, "mangler_nokkel");
  });

  it.each([
    ["feil form", { bevis: "hemmelig" }],
    ["mangler refleksjonsforslag", { bevis: [] }],
  ])("modellsvar med %s gir ugyldig_svar", async (_navn, modellsvar) => {
    svarer(modellsvar);
    const svar = await rute.POST(post(foresporsel()));
    expect(svar.status).toBe(502);
    expect(JSON.stringify(await svar.json())).not.toContain("hemmelig");
  });

  it("tabellsjekken (BevisSvar): forslag over MAKS_TEKST_TEGN forkaster hele tabellen med ugyldig_svar", async () => {
    svarer({
      bevis: [godtBevis],
      refleksjonsforslag: [{ kravId: "K1", tekst: "hemmelig".repeat(Math.ceil((MAKS_TEKST_TEGN + 1) / 8)) }],
    });
    const svar = await rute.POST(post(foresporsel()));
    expect(svar.status).toBe(502);
    expect(svar.headers.get("cache-control")).toBe("no-store");
    const kropp = await svar.json();
    expect(kropp.feil.kode).toBe("ugyldig_svar");
    expect(kropp).not.toHaveProperty("bevistabell");
    expect(JSON.stringify(kropp)).not.toContain("hemmelig");
  });

  it.each([
    ["ikke JSON", "{ikke json"],
    ["tom kropp", ""],
    ["feil modus", { ...foresporsel(), modus: "test" }],
    ["mangler krav", { ...foresporsel(), krav: undefined }],
    ["krav-ID uten prefiks", foresporsel({ krav: [{ id: "1", tekst: "x" }] })],
    ["erfarings-ID uten prefiks", foresporsel({ erfaringer: [{ ...e1, id: "X1" }] })],
    ["svar over grensen", foresporsel({ logg: [{ type: "svar", id: "S1", tekst: "x".repeat(MAKS_TEKST_TEGN + 1) }] })],
  ])("%s gir ugyldig_foresporsel, og modellen kalles ikke", async (_navn, body) => {
    const kall = svarer({ bevis: [], refleksjonsforslag: [] });
    await forventFeil(await rute.POST(post(body)), 400, "ugyldig_foresporsel");
    expect(kall).toHaveLength(0);
  });
});
