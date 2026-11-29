import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { tomOkt, type Okt } from "@/kjerne/okt";
import { Flytskall } from "@/klient/skall/flytskall";

// Demobanneret (UX-DR17) vises bare i demomodus og har ingen lukkeknapp.
let okt: Okt;
vi.mock("@/klient/okt/kontekst", () => ({ useOkt: () => okt, useOktDispatch: () => vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/samtale",
}));

const TEKST = "Demomodus – eksempelsvar, ingen API-nøkkel";
const vis = () => renderToString(<Flytskall>innhold</Flytskall>);

describe("Demobanner i Flytskall", () => {
  it("vises over skallet i demomodus, uten knapper", () => {
    okt = { ...tomOkt(), modus: "demo" };
    const html = vis();
    expect(html).toContain(TEKST);
    // Alt foran headeren er banneret: ingen knapper eller lenker der.
    const foran = html.slice(0, html.indexOf("<header"));
    expect(foran).toContain(TEKST);
    expect(foran).not.toMatch(/<(button|a)[\s>]/);
  });

  it("vises ikke i ekte modus", () => {
    okt = { ...tomOkt(), modus: "ekte" };
    expect(vis()).not.toContain(TEKST);
  });
});
