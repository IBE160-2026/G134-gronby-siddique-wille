import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import { annonsetilstand } from "@/kjerne/annonse";

vi.mock("server-only", () => ({}));

const { lesDemoAnnonse, demoAnnonseFil } = await import("@/server/demoannonse");

describe("lesDemoAnnonse", () => {
  it("peker på testannonse A i fixtures", () => {
    expect(demoAnnonseFil()).toBe(path.join(process.cwd(), "fixtures", "testsett-a", "annonse-a.md"));
  });

  it("gir teksten i annonse-a.md, og den er gyldig for «Finn krav»", async () => {
    const tekst = await lesDemoAnnonse();
    expect(tekst).toBe(readFileSync(demoAnnonseFil(), "utf8"));
    expect(tekst).toContain("Vi ser etter deg som har");
    expect(annonsetilstand(tekst)).toBe("ok");
  });

  it("mangler filen, feiler kallet høyt", async () => {
    await expect(lesDemoAnnonse("/finnes/ikke/annonse.md")).rejects.toThrow();
  });
});
