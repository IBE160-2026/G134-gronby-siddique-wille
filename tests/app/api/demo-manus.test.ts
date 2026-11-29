import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// Demomappen regnes ut fra `process.cwd()`, så cwd pekes til en midlertidig mappe.
let rot: string;
let demo: string;
let rute: typeof import("@/app/api/demo/manus/route");

beforeAll(async () => {
  rot = mkdtempSync(path.join(tmpdir(), "manus-rute-"));
  demo = path.join(rot, "fixtures", "testsett-a", "demo");
  vi.spyOn(process, "cwd").mockReturnValue(rot);
  vi.resetModules();
  rute = await import("@/app/api/demo/manus/route");
});

afterEach(() => {
  rmSync(demo, { recursive: true, force: true });
});

afterAll(() => {
  vi.restoreAllMocks();
  rmSync(rot, { recursive: true, force: true });
});

describe("GET /api/demo/manus", () => {
  it("kjører i Node og caches aldri (AD-2)", () => {
    expect(rute.runtime).toBe("nodejs");
    expect(rute.dynamic).toBe("force-dynamic");
  });

  it("svarer med manuset, uten cache", async () => {
    mkdirSync(demo, { recursive: true });
    writeFileSync(path.join(demo, "manus.json"), JSON.stringify({ svar: ["Hei", "Takk"] }));
    const svar = await rute.GET();
    expect(svar.status).toBe(200);
    expect(svar.headers.get("cache-control")).toBe("no-store");
    expect(await svar.json()).toEqual({ svar: ["Hei", "Takk"] });
  });

  it.each([
    ["manus.json mangler", undefined],
    ["manus.json har feil form", JSON.stringify({ svar: 1 })],
  ])("%s gir 502 ugyldig_svar uten å lekke innhold", async (_navn, innhold) => {
    mkdirSync(demo, { recursive: true });
    if (innhold !== undefined) writeFileSync(path.join(demo, "manus.json"), innhold);
    const svar = await rute.GET();
    expect(svar.status).toBe(502);
    expect((await svar.json()).feil.kode).toBe("ugyldig_svar");
  });
});
