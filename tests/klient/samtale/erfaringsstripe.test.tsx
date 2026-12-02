import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { tomOkt, type Okt } from "@/kjerne/okt";
import { Erfaringsstripe, stripetekst } from "@/klient/samtale/erfaringsstripe";

import { fangede, sporsmal, svar } from "../../kjerne/hjelpere";

// Render-test i node-miljøet: breakpointene er CSS og kan ikke måles her, men
// teksten og at begge variantene finnes i markupen kan.
let okt: Okt = tomOkt();
vi.mock("@/klient/okt/kontekst", () => ({ useOkt: () => okt }));

describe("stripetekst (UX-DR20)", () => {
  it.each([
    [0, "0 av 3 · Vis erfaringer"],
    [2, "2 av 3 · Vis erfaringer"],
    [3, "3 av 3 · Vis erfaringer"],
    [4, "4 · Vis erfaringer"],
  ])("%i fangede: «%s»", (antall, tekst) => {
    expect(stripetekst(antall)).toBe(tekst);
  });
});

describe("Erfaringsstripe", () => {
  it("viser antallet i stripen, skjules fra lg og har både stripe (md) og Sheet-utløser (under md)", () => {
    okt = { ...tomOkt(), modus: "ekte", logg: [sporsmal("A1"), svar("S1")], erfaringer: fangede(2) };
    const html = renderToString(<Erfaringsstripe />);
    expect(html).toContain("2 av 3 · Vis erfaringer");
    expect(html).toContain("lg:hidden");
    expect(html).toContain("hidden md:block");
    expect(html).toContain("md:hidden");
  });
});
