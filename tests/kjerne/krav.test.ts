import { describe, expect, it } from "vitest";

import { rensKrav } from "@/kjerne/krav";

const t = (...tekster: string[]) => tekster.map((tekst) => ({ tekst }));

describe("rensKrav", () => {
  it("trimmer, fjerner tomme og eksakte duplikater etter trim", () => {
    expect(rensKrav(t("  A ", "A", ""))).toEqual(t("A"));
  });

  it("beholder rekkefølgen og første forekomst", () => {
    expect(rensKrav(t("B", " A", "B ", "C", "   "))).toEqual(t("B", "A", "C"));
  });

  it("skiller på store og små bokstaver (bare eksakte duplikater fjernes)", () => {
    expect(rensKrav(t("Excel", "excel"))).toEqual(t("Excel", "excel"));
  });

  it("tom liste er gyldig", () => {
    expect(rensKrav([])).toEqual([]);
  });

  it("endrer ikke input", () => {
    const krav = t(" A ");
    rensKrav(krav);
    expect(krav).toEqual(t(" A "));
  });
});
