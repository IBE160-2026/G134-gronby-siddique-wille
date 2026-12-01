import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { KravSvar } from "@/kjerne/skjema";
import { hentStatus } from "@/server/status";

vi.mock("server-only", () => ({}));

// Ekte rute og ekte `DemoModell` mot de innsjekkede demofilene i `fixtures/`
// (cwd er prosjektroten). Ingen nøkkel, ingen nettverk (AD-10).
let rute: typeof import("@/app/api/krav/route");
let annonse: string;

beforeAll(async () => {
  rute = await import("@/app/api/krav/route");
  const { lesDemoAnnonse } = await import("@/server/demoannonse");
  // CRLF fra en Windows-utsjekk skal ikke felle den ordrette sjekken.
  annonse = (await lesDemoAnnonse()).replace(/\r\n/g, "\n");
});

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("Demo skal ikke bruke nettverk"))));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function post(body: unknown): Request {
  return new Request("http://127.0.0.1/api/krav", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/krav i demomodus med testsett A", () => {
  it("gir det lagrede kravsvaret uten nøkkel og uten nettverkskall", async () => {
    const svar = await rute.POST(post({ modus: "demo", versjon: 0, annonse }));
    expect(svar.status).toBe(200);
    expect(svar.headers.get("cache-control")).toBe("no-store");
    const body = KravSvar.parse(await svar.json());
    expect(body.krav).toHaveLength(5);
    expect(body.krav[0].tekst).toContain("kundekontakt");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("hver kravtekst står ordrett som et punkt i annonsen", async () => {
    const body = KravSvar.parse(await (await rute.POST(post({ modus: "demo", versjon: 0, annonse }))).json());
    for (const { tekst } of body.krav) expect(annonse).toContain(`- ${tekst}\n`);
  });

  it("demomappen teller som demodata (Start kan aktivere «Prøv demomodus»)", async () => {
    expect((await hentStatus({ env: {} })).harDemodata).toBe(true);
  });
});
