import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { kravrader, type Kravrad } from "@/kjerne/bevistabell";
import { tomOkt, type Okt } from "@/kjerne/okt";
import { KravradDekket } from "@/klient/bevistabell/kravraddekket";
import { MARKERT_ETIKETT } from "@/klient/samtale/chatboble";

import { erfaring, svar } from "../../kjerne/hjelpere";

// Collapsible og Sheet rendres åpne og uten portal, så lenkene under
// «+N bevis til» og innholdet hver lenke åpner, kan sjekkes (story 3.4).
vi.mock("@/components/ui/collapsible", () => ({
  Collapsible: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  CollapsibleTrigger: ({ children }: { children: ReactNode }) => <button>{children}</button>,
  CollapsibleContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ children }: { children: ReactNode }) => <section data-test="sheet">{children}</section>,
  SheetTrigger: ({ children, className }: { children: ReactNode; className?: string }) => (
    <button className={className}>{children}</button>
  ),
  SheetContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SheetHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SheetTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
  SheetDescription: ({ children }: { children: ReactNode }) => <p>{children}</p>,
}));

const S2 = "Jeg fordelte oppgavene i gruppa og satte opp ukentlige møter.";
const S3 = "På lageret lærte jeg opp to nye vikarer.";
const pos = (tekst: string, del: string) => {
  const start = tekst.indexOf(del);
  if (start === -1) throw new Error(`«${del}» finnes ikke`);
  return { start, slutt: start + del.length };
};

let okt: Okt;
vi.mock("@/klient/okt/kontekst", () => ({ useOkt: () => okt }));

function rad(): Extract<Kravrad, { status: "dekket" }> {
  okt = {
    ...tomOkt(),
    modus: "ekte",
    logg: [
      { type: "sporsmal", id: "A1", tekst: "Fortell om et samarbeid.", gjelder: null },
      svar("S2", S2),
      svar("S3", S3),
    ],
    erfaringer: [
      erfaring("E1", { tittel: "Butikkjobb" }),
      erfaring("E2", { tittel: "Gruppeoppgave" }),
    ],
    krav: [{ id: "K2", tekst: "Samarbeid i team" }],
    bevistabell: [
      {
        kravId: "K2",
        bevis: [
          { erfaringId: "E2", svarId: "S2", ...pos(S2, "Jeg fordelte oppgavene") },
          { erfaringId: "E1", svarId: "S3", ...pos(S3, "lærte jeg opp") },
          { erfaringId: "E2", svarId: "S2", ...pos(S2, "ukentlige møter") },
        ],
        refleksjonsforslag: "",
      },
    ],
  };
  const [k2] = kravrader(okt);
  if (k2.status !== "dekket") throw new Error("K2 skal være dekket");
  return k2;
}

const tekst = (html: string) => html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "");

describe("KravradDekket – «Vis i samtalen» per bevis (CAP-1, CAP-2)", () => {
  it("hvert bevis, også under «+N bevis til», har en lenke som markerer sitt eget svar", () => {
    const html = renderToString(<KravradDekket rad={rad()} />);
    const sheets = [...html.matchAll(/<section data-test="sheet">([\s\S]*?)<\/section>/g)].map(
      (t) => t[1],
    );
    expect(sheets).toHaveLength(3);
    const markerte = sheets.map((s) =>
      [...s.matchAll(/id="logg-([^"]+)"[^>]*data-markert="true"/g)].map((t) => t[1]),
    );
    expect(markerte).toEqual([["S2"], ["S3"], ["S2"]]);
    for (const s of sheets) {
      expect(tekst(s)).toContain("Vis i samtalen");
      expect(tekst(s)).toContain("Fra samtalen");
      expect(tekst(s)).toContain("Bevis for: Samarbeid i team");
      expect(tekst(s)).toContain(MARKERT_ETIKETT);
    }
  });

  it("lenken er halvfet med link-stil", () => {
    const html = renderToString(<KravradDekket rad={rad()} />);
    const lenke = html.match(/<button class="([^"]*)">Vis i samtalen<\/button>/)?.[1] ?? "";
    expect(lenke.split(/\s+/)).toEqual(expect.arrayContaining(["text-primary", "font-semibold"]));
  });
});
