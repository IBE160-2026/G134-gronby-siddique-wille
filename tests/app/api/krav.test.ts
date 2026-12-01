import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { MAKS_ANNONSE_TEGN, MAKS_LISTE, MAKS_TEKST_TEGN, MIN_ANNONSE_TEGN } from "@/kjerne/regler";
import type { KravForesporsel } from "@/kjerne/skjema";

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
let rute: typeof import("@/app/api/krav/route");
let ModellFeil: typeof import("@/server/modell/grensesnitt").ModellFeil;

const PROMPT = "Kravprompt for test";
const ANNONSE = "Vi ser etter deg som har erfaring med kundekontakt. ".repeat(5);

beforeAll(async () => {
  rot = mkdtempSync(path.join(tmpdir(), "krav-rute-"));
  demo = path.join(rot, "fixtures", "testsett-a", "demo");
  mkdirSync(demo, { recursive: true });
  mkdirSync(path.join(rot, "prompts"));
  writeFileSync(path.join(rot, "prompts", "krav.md"), PROMPT);
  vi.spyOn(process, "cwd").mockReturnValue(rot);
  vi.resetModules();
  rute = await import("@/app/api/krav/route");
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

function foresporsel(overstyr: Partial<KravForesporsel> = {}): KravForesporsel {
  return { modus: "ekte", versjon: 0, annonse: ANNONSE, ...overstyr };
}

function post(body: unknown, init: RequestInit = {}): Request {
  return new Request("http://127.0.0.1/api/krav", {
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

/** Sjekker status, kode og `no-store`, og gir kroppen (leses bare én gang). */
async function forventFeil(svar: Response, status: number, kode: string): Promise<unknown> {
  expect(svar.status).toBe(status);
  expect(svar.headers.get("cache-control")).toBe("no-store");
  const body = await svar.json();
  expect(body.feil.kode).toBe(kode);
  return body;
}

describe("POST /api/krav", () => {
  it("kjører i Node og caches aldri (AD-2)", () => {
    expect(rute.runtime).toBe("nodejs");
    expect(rute.dynamic).toBe("force-dynamic");
  });

  it("ekte: sender prompt, annonse og request.signal til modellen, og gir kravlisten", async () => {
    const krav = [{ tekst: "Erfaring med kundekontakt" }, { tekst: "Gode engelskkunnskaper" }];
    const kall = svarer({ krav });
    const kontroller = new AbortController();
    const svar = await rute.POST(post(foresporsel(), { signal: kontroller.signal }));

    expect(svar.status).toBe(200);
    expect(svar.headers.get("cache-control")).toBe("no-store");
    expect(await svar.json()).toEqual({ krav });
    expect(kall).toHaveLength(1);
    expect(kall[0].steg).toBe("krav");
    expect(kall[0].system).toBe(PROMPT);
    expect(kall[0].antallSvar).toBe(0);
    expect(JSON.parse(kall[0].melding)).toEqual({ annonse: ANNONSE });
    expect(kall[0].signal).toBeInstanceOf(AbortSignal);
    kontroller.abort();
    expect(kall[0].signal?.aborted).toBe(true);
  });

  it("tom kravliste gir 200 { krav: [] } (AD-9)", async () => {
    svarer({ krav: [] });
    const svar = await rute.POST(post(foresporsel()));
    expect(svar.status).toBe(200);
    expect(svar.headers.get("cache-control")).toBe("no-store");
    expect(await svar.json()).toEqual({ krav: [] });
  });

  it("rydder listen: trim, tomme og duplikater fjernes", async () => {
    svarer({ krav: [{ tekst: "  A " }, { tekst: "A" }, { tekst: "" }] });
    const svar = await rute.POST(post(foresporsel()));
    expect(svar.status).toBe(200);
    expect(svar.headers.get("cache-control")).toBe("no-store");
    expect(await svar.json()).toEqual({ krav: [{ tekst: "A" }] });
  });

  it("demo: lagret kravsvar uten prompt", async () => {
    writeFileSync(path.join(demo, "krav.json"), JSON.stringify({ krav: [{ tekst: "Demo-krav" }] }));
    const svar = await rute.POST(post(foresporsel({ modus: "demo" })));
    expect(svar.status).toBe(200);
    expect(await svar.json()).toEqual({ krav: [{ tekst: "Demo-krav" }] });
  });

  it("demo uten demodata gir ugyldig_svar", async () => {
    rmSync(path.join(demo, "krav.json"), { force: true });
    await forventFeil(await rute.POST(post(foresporsel({ modus: "demo" }))), 502, "ugyldig_svar");
  });

  it("demo laster ingen prompt", async () => {
    const kall = svarer({ krav: [] });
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

  it.each([
    ["krav over MAKS_TEKST_TEGN", { krav: [{ tekst: "hemmelig" + "x".repeat(MAKS_TEKST_TEGN) }] }],
    ["for mange krav", { krav: Array.from({ length: MAKS_LISTE + 1 }, (_, i) => ({ tekst: `hemmelig ${i}` })) }],
    ["feil form", { krav: "hemmelig" }],
  ])("modellsvar med %s gir ugyldig_svar", async (_navn, modellsvar) => {
    svarer(modellsvar);
    const body = await forventFeil(await rute.POST(post(foresporsel())), 502, "ugyldig_svar");
    expect(JSON.stringify(body)).not.toContain("hemmelig");
  });

  it("over MAKS_LISTE bare på grunn av duplikater og tomme: 200 med ryddet liste", async () => {
    const krav = Array.from({ length: MAKS_LISTE + 5 }, (_, i) => ({ tekst: i % 2 ? "A" : i % 3 ? "" : " B " }));
    svarer({ krav });
    const svar = await rute.POST(post(foresporsel()));
    expect(svar.status).toBe(200);
    expect(await svar.json()).toEqual({ krav: [{ tekst: "B" }, { tekst: "A" }] });
  });

  it("krav som bare er for langt på grunn av mellomrom i endene: 200 etter trim", async () => {
    const tekst = "x".repeat(MAKS_TEKST_TEGN);
    svarer({ krav: [{ tekst: `   ${tekst}   ` }] });
    const svar = await rute.POST(post(foresporsel()));
    expect(svar.status).toBe(200);
    expect(await svar.json()).toEqual({ krav: [{ tekst }] });
  });

  it.each([
    ["ikke JSON", "{ikke json"],
    ["tom kropp", ""],
    ["feil modus", { ...foresporsel(), modus: "test" }],
    ["mangler annonse", { modus: "ekte", versjon: 0 }],
    ["for kort annonse", foresporsel({ annonse: "a".repeat(MIN_ANNONSE_TEGN - 1) })],
    ["for kort etter trim", foresporsel({ annonse: `  ${"a".repeat(MIN_ANNONSE_TEGN - 1)}   ` })],
    ["for lang annonse", foresporsel({ annonse: "a".repeat(MAKS_ANNONSE_TEGN + 1) })],
  ])("%s gir ugyldig_foresporsel, og modellen kalles ikke", async (_navn, body) => {
    const kall = svarer({ krav: [] });
    await forventFeil(await rute.POST(post(body)), 400, "ugyldig_foresporsel");
    expect(kall).toHaveLength(0);
  });

  it("annonse nøyaktig på grensene godtas", async () => {
    svarer({ krav: [] });
    expect((await rute.POST(post(foresporsel({ annonse: "a".repeat(MIN_ANNONSE_TEGN) })))).status).toBe(200);
    expect((await rute.POST(post(foresporsel({ annonse: "a".repeat(MAKS_ANNONSE_TEGN) })))).status).toBe(200);
  });

  it("ekte uten nøkkel gir mangler_nokkel", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await forventFeil(await rute.POST(post(foresporsel())), 400, "mangler_nokkel");
  });
});
