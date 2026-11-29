import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { LoggOppforing } from "@/kjerne/okt";
import { Samtaleutdrag } from "@/klient/bevistabell/visisamtalen";
import { Chatboble, MARKERT_ETIKETT } from "@/klient/samtale/chatboble";

// Innholdet i Sheet rendres uten portal (story 3.4). Åpning, Esc og
// fokusretur kommer fra base-ui Dialog og sjekkes manuelt.
const LOGG: LoggOppforing[] = [
  { type: "sporsmal", id: "A1", tekst: "Hva var rollen din?", gjelder: null },
  { type: "svar", id: "S1", tekst: "Deltid i butikk." },
  { type: "sporsmal", id: "A2", tekst: "Hva gjorde du da det ble travelt?", gjelder: "E1" },
  { type: "svar", id: "S2", tekst: "Jeg tok køen i kassa." },
  { type: "rettelse", id: "R1", erfaringId: "E1", felt: "rolle", tekst: "Rettet rolle" },
];

const vis = (svarId: string) => renderToString(<Samtaleutdrag logg={LOGG} svarId={svarId} />);
const bobler = (html: string) =>
  [...html.matchAll(/<div id="logg-([^"]+)"([^>]*)>([\s\S]*?)<\/div>/g)].map((t) => ({
    id: t[1],
    attr: t[2],
    innhold: t[3],
  }));

describe("Samtaleutdrag (FR-6, UX-DR14)", () => {
  it("viser hele loggen med spørsmål og svar i rekkefølge, uten rettelser", () => {
    const html = vis("S2");
    expect(bobler(html).map((b) => b.id)).toEqual(["A1", "S1", "A2", "S2"]);
    expect(html).not.toContain("Rettet rolle");
  });

  it("markerer bare svaret beviset bygger på, med covered, etikett og tabIndex -1", () => {
    const html = vis("S2");
    const markerte = bobler(html).filter((b) => b.attr.includes("data-markert"));
    expect(markerte.map((b) => b.id)).toEqual(["S2"]);
    const [s2] = markerte;
    expect(s2.attr).toMatch(/\bbg-covered\b/);
    expect(s2.attr).toMatch(/\btext-covered-foreground\b/);
    expect(s2.attr).toContain('tabindex="-1"');
    expect(s2.attr).toMatch(/\bfocus:ring-3\b/);
    expect(s2.attr).toMatch(/\bfocus:ring-primary\b/);
    expect(s2.innhold).toContain(MARKERT_ETIKETT);
    // Skilletegn for skjermleser mellom etiketten og svaret.
    expect(s2.innhold).toMatch(/<span class="sr-only">: <\/span>/);
    expect(s2.innhold).toContain("Jeg tok køen i kassa.");
  });

  it("andre bobler er umarkerte og uten tabIndex", () => {
    const andre = bobler(vis("S2")).filter((b) => b.id !== "S2");
    expect(andre).toHaveLength(3);
    for (const b of andre) {
      expect(b.attr).not.toMatch(/data-markert|tabindex|bg-covered/);
      expect(b.innhold).not.toContain(MARKERT_ETIKETT);
    }
  });

  it("en ID som ikke er et svar, markerer ingenting (AD-5)", () => {
    for (const id of ["A1", "R1", "S9"]) {
      const html = vis(id);
      expect(bobler(html)).toHaveLength(4);
      expect(html).not.toMatch(/data-markert|bg-covered/);
    }
  });

  it("Chatboble markerer aldri en assistentmelding, selv med markert", () => {
    const html = renderToString(
      <Chatboble melding={{ id: "A1", rolle: "assistent", tekst: "Hei?" }} markert />,
    );
    expect(html).not.toMatch(/data-markert|bg-covered|tabindex/);
  });
});
