import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  FORHANDSVISNING,
  KOPIER,
  LAST_NED,
  Eksportvisning,
} from "@/klient/eksport/eksportdialog";

// Innholdet i Dialog rendres uten portal. Åpning, Esc, fokusretur, kopiering
// og markering i nettleseren sjekkes manuelt (krever DOM).
const TEKST = "Krav og bevis\n\n1. Kundekontakt\n   - Butikkjobb: «jeg tok køen & <ventet>»\n";

const vis = (tekst = TEKST) => renderToString(<Eksportvisning tekst={tekst} />);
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
