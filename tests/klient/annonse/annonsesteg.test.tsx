import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { tomOkt, type Okt } from "@/kjerne/okt";
import type { Handling } from "@/klient/okt/reducer";

// Annonsesteg testes uten DOM: økten og navigasjonen er falske, og `Annonseflate` fanger propsene slik at koblingen kan leses av.
let okt: Okt;
const dispatch = vi.fn<(h: Handling) => void>();
const push = vi.fn();
let props: {
  verdi: string;
  last?: boolean;
  onFinnKrav: () => void;
};

vi.mock("@/klient/okt/kontekst", () => ({ useOkt: () => okt, useOktDispatch: () => dispatch }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/klient/annonse/annonseflate", () => ({
  Annonseflate: (p: typeof props) => {
    props = p;
    return null;
  },
}));

const { Annonsesteg } = await import("@/klient/annonse/annonsesteg");

const DEMO = "Testannonse A ".repeat(20);

function vis(modus: Okt["modus"], annonse = "") {
  okt = { ...tomOkt(), modus, annonse };
  renderToString(<Annonsesteg demoAnnonse={DEMO} />);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Annonsesteg", () => {
  it("demo: feltet viser testannonse A og er låst, selv om økten har en annen annonse", () => {
    vis("demo", "en gammel annonse");
    expect(props.verdi).toBe(DEMO);
    expect(props.last).toBe(true);
  });

  it("demo: «Finn krav» lagrer testannonse A, så går den til /krav", () => {
    vis("demo", "en gammel annonse");
    props.onFinnKrav();
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith({ type: "settAnnonse", tekst: DEMO });
    expect(push).toHaveBeenCalledWith("/krav");
  });

  it("ekte: feltet viser studentens annonse, er redigerbart og lagrer utkastet", () => {
    vis("ekte", "min egen annonse");
    expect(props.verdi).toBe("min egen annonse");
    expect(props.last).toBe(false);
    props.onFinnKrav();
    expect(dispatch).toHaveBeenCalledWith({ type: "settAnnonse", tekst: "min egen annonse" });
  });
});
