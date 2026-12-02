import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { lagEksport } from "@/kjerne/eksport";
import { tomOkt, type Okt } from "@/kjerne/okt";
import {
  FORHANDSVISNING,
  KOPIER,
  LAST_NED,
  Eksportinnhold,
  Eksportvisning,
} from "@/klient/eksport/eksportdialog";

import { erfaring, felt as rhrFelt, svar } from "../../kjerne/hjelpere";

let okt: Okt = tomOkt();
vi.mock("@/klient/okt/kontekst", () => ({
  useOkt: () => okt,
  useOktDispatch: () => vi.fn(),
}));

// Innholdet i Dialog rendres uten portal. Åpning, Esc, fokusretur, kopiering
// og markering i nettleseren sjekkes manuelt (krever DOM).
const TEKST = "Krav og bevis\n\n1. Kundekontakt\n   - Butikkjobb: «jeg tok køen & <ventet>»\n";

const vis = (tekst = TEKST) => renderToString(<Eksportvisning tekst={tekst} />);
/** Teksten i forhåndsvisningen, slik nettleseren viser den. */
const forhandsvisning = (html: string) =>
  avkod(html.match(/<textarea\b[^>]*>([\s\S]*?)<\/textarea>/)?.[1] ?? "").replace(/^\n/, "");
const avkod = (html: string) =>
  html
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");

describe("Eksportvisning (FR-8, UX-DR16)", () => {
  it("forhåndsvisningen er en skrivebeskyttet tekstflate med nøyaktig eksportteksten", () => {
    const html = vis();
    const felt = html.match(/<textarea\b([^>]*)>([\s\S]*?)<\/textarea>/);
    expect(felt).not.toBeNull();
    const [, attr, innhold] = felt!;
    expect(attr).toMatch(/\breadOnly=""|\breadonly=""/);
    // React legger til ett linjeskift først i <textarea>, som nettleseren fjerner.
    expect(avkod(innhold).replace(/^\n/, "")).toBe(TEKST);
  });

  it("forhåndsvisningen har en synlig etikett koblet med id", () => {
    const html = vis();
    const id = html.match(/<textarea\b[^>]*\bid="([^"]+)"/)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`<label for="${id}" class="text-sm font-medium">${FORHANDSVISNING}</label>`);
  });

  it("er umarkert før noe er forsøkt kopiert", () => {
    expect(vis()).not.toMatch(/\sdata-markert=/);
  });

  it("har «Last ned .txt» og «Kopier», med «Kopier» som primærknapp sist", () => {
    const knapper = [...vis().matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)];
    expect(knapper.map((k) => k[2])).toEqual([LAST_NED, KOPIER]);
    expect(knapper[0][1]).toMatch(/\bbg-background\b/);
    expect(knapper[0][1]).not.toMatch(/\bbg-primary\b/);
    expect(knapper[1][1]).toMatch(/\bbg-primary\b/);
  });

  it("har en tom statusregion i dialogen for kunngjøring av kopiresultatet", () => {
    expect(vis()).toContain('<p role="status" class="sr-only"></p>');
  });
});

describe("Eksportinnhold (CAP-1)", () => {
  const S1 = "Vi var to på kassa i julehandelen, og jeg tok køen.";
  const del = "jeg tok køen";

  it("forhåndsvisningen er nøyaktig lagEksport for hele økten", () => {
    okt = {
      ...tomOkt(),
      modus: "ekte",
      logg: [svar("S1", S1)],
      erfaringer: [
        erfaring("E1", {
          tittel: "Butikkjobb",
          rolle: rhrFelt("Kasseansvarlig", ["S1"]),
          handling: rhrFelt("Tok køen", ["S1"]),
          resultat: rhrFelt("Færre klager", ["S1"]),
        }),
      ],
      krav: [
        { id: "K1", tekst: "Kundekontakt" },
        { id: "K2", tekst: "Erfaring med Excel" },
      ],
      bevistabell: [
        {
          kravId: "K1",
          bevis: [{ erfaringId: "E1", svarId: "S1", start: S1.indexOf(del), slutt: S1.indexOf(del) + del.length }],
          refleksjonsforslag: "",
        },
        { kravId: "K2", bevis: [], refleksjonsforslag: "Tenk på: regneark?" },
      ],
    };
    const forventet = lagEksport(okt);
    // Alle delene av økten er med: sitat fra loggen, hull og erfaringene.
    expect(forventet).toContain("«jeg tok køen»");
    expect(forventet).toContain("Tenk på: regneark?");
    expect(forventet).toContain("Rolle: Kasseansvarlig");
    expect(forhandsvisning(renderToString(<Eksportinnhold />))).toBe(forventet);
  });
});
