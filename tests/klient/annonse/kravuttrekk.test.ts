import { describe, expect, it } from "vitest";

import { valgtAnnonse } from "@/klient/annonse/kravuttrekk";

describe("valgtAnnonse", () => {
  it("demo: alltid testannonse A, uansett utkast", () => {
    expect(valgtAnnonse("demo", "min egen tekst", "TESTANNONSE")).toBe("TESTANNONSE");
  });

  it("ekte og ingen modus: studentens utkast", () => {
    expect(valgtAnnonse("ekte", "min egen tekst", "TESTANNONSE")).toBe("min egen tekst");
    expect(valgtAnnonse(null, "min egen tekst", "TESTANNONSE")).toBe("min egen tekst");
  });
});
