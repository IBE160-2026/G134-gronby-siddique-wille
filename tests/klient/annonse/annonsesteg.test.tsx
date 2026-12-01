import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { tomOkt, type Okt } from "@/kjerne/okt";
import type { Handling } from "@/klient/okt/reducer";

// Annonsesteg testes uten DOM: økten, navigasjonen og selve kravkallet er
// falske, og `Annonseflate` fanger propsene slik at koblingen kan leses av.
let okt: Okt;
const dispatch = vi.fn<(h: Handling) => void>();
const push = vi.fn();
const startKravuttrekk = vi.fn<(okt: Okt, tekst: string, valg: unknown) => Promise<void>>(async () => {});
let props: {
  verdi: string;
  last?: boolean;
  onFinnKrav: () => void;
};

vi.mock("@/klient/okt/kontekst", () => ({ useOkt: () => okt, useOktDispatch: () => dispatch }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/klient/annonse/api", () => ({ hentKrav: vi.fn() }));
vi.mock("@/klient/annonse/annonseflate", () => ({
  Annonseflate: (p: typeof props) => {
    props = p;
    return null;
  },
}));
vi.mock("@/klient/annonse/kravuttrekk", async (original) => ({
  ...(await original<typeof import("@/klient/annonse/kravuttrekk")>()),
  startKravuttrekk,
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

  it("demo: «Finn krav» sender testannonse A, så går den til /krav", () => {
    vis("demo", "en gammel annonse");
    props.onFinnKrav();
    expect(startKravuttrekk).toHaveBeenCalledTimes(1);
    expect(startKravuttrekk.mock.calls[0][1]).toBe(DEMO);
    expect(push).toHaveBeenCalledWith("/krav");
  });

  it("ekte: feltet viser studentens annonse, er redigerbart og sender utkastet", () => {
    vis("ekte", "min egen annonse");
    expect(props.verdi).toBe("min egen annonse");
    expect(props.last).toBe(false);
    props.onFinnKrav();
    expect(startKravuttrekk.mock.calls[0][1]).toBe("min egen annonse");
  });
});
