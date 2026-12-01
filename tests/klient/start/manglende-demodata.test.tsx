import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Startflate } from "@/klient/start/startflate";
import { hentStartstatus } from "@/klient/start/startvalg";
import { MANGLER_DEMODATA, PROV_DEMOMODUS } from "@/klient/start/tekster";

/** Story 5.4: svaret fra `GET /api/status` går hele veien til Start-siden. */
async function startsideFor(svar: Response | Error, avkrysset = true): Promise<string> {
  const hent = (async () => {
    if (svar instanceof Error) throw svar;
    return svar;
  }) as typeof fetch;
  const status = await hentStartstatus(hent);
  return renderToString(
    <Startflate status={status} avkrysset={avkrysset} onAvkrysset={() => {}} onStart={() => {}} />,
  );
}

function demoknapp(html: string): string {
  const treff = [...html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].find(
    (t) => t[1].replace(/<[^>]+>/g, "") === PROV_DEMOMODUS,
  );
  if (!treff) throw new Error("Fant ikke demoknappen");
  return treff[0].slice(0, treff[0].indexOf(">") + 1);
}

const deaktivert = (tag: string) => /\sdisabled(=""|\s|>)/.test(tag) || tag.includes('aria-disabled="true"');

describe("manglende demodata på Start (story 5.4)", () => {
  it("harDemodata: false deaktiverer «Prøv demomodus» og viser meldingen", async () => {
    const html = await startsideFor(Response.json({ harNokkel: true, harDemodata: false }));
    expect(deaktivert(demoknapp(html))).toBe(true);
    expect(html).toContain(`<p id="start-mangler-demodata">${MANGLER_DEMODATA}</p>`);
    expect(MANGLER_DEMODATA).toBe("Demodata mangler. Se README.");
  });

  it("harDemodata: true gir aktiv knapp og ingen melding", async () => {
    const html = await startsideFor(Response.json({ harNokkel: true, harDemodata: true }));
    expect(deaktivert(demoknapp(html))).toBe(false);
    expect(html).not.toContain(MANGLER_DEMODATA);
  });

  it.each([
    ["feilstatus", () => new Response("feil", { status: 500 })],
    ["ugyldig svar", () => Response.json({ harNokkel: "ja" })],
    ["nettverksfeil", () => new Error("nett")],
    ["manglende harDemodata", () => Response.json({ harNokkel: true })],
    ["200 uten JSON", () => new Response("<html>", { status: 200 })],
  ])("%s gir deaktivert knapp og meldingen", async (_navn, lag) => {
    const html = await startsideFor(lag());
    expect(deaktivert(demoknapp(html))).toBe(true);
    expect(html).toContain(MANGLER_DEMODATA);
  });

  it("knappen peker til meldingen med aria-describedby", async () => {
    const html = await startsideFor(Response.json({ harNokkel: true, harDemodata: false }));
    expect(demoknapp(html)).toContain('aria-describedby="start-mangler-demodata"');
  });

  it("demomodus avhenger bare av demodata, ikke av nøkkel eller avkrysning", async () => {
    const html = await startsideFor(
      Response.json({ harNokkel: false, harDemodata: true }),
      false,
    );
    expect(deaktivert(demoknapp(html))).toBe(false);
    expect(html).not.toContain(MANGLER_DEMODATA);
  });

  it("meldingen vises ikke mens status lastes, men knappen er deaktivert", () => {
    const html = renderToString(
      <Startflate status={null} avkrysset onAvkrysset={() => {}} onStart={() => {}} />,
    );
    expect(deaktivert(demoknapp(html))).toBe(true);
    expect(html).not.toContain(MANGLER_DEMODATA);
  });
});
