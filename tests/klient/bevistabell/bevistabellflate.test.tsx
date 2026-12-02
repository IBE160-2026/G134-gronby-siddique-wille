import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import {
  INGEN_KRAV_A_KOBLE,
  KOBLER_KRAV,
  OVERSKRIFT_BEVIS,
  OVERSKRIFT_INGEN_DEKKET,
} from "@/kjerne/bevistabell";
import { tomOkt, type Okt } from "@/kjerne/okt";
import { STANDARD_REFLEKSJON } from "@/kjerne/regler";
import { Bevistabellflate } from "@/klient/bevistabell/bevistabellflate";
import { oktReducer } from "@/klient/okt/reducer";

import { erfaring, svar } from "../../kjerne/hjelpere";

// Render-tester i node-miljøet (som kravflate.test.tsx). Økten og ruteren er
// mocket; effekten (kallet til /api/bevis) kjører ikke i renderToString.
let okt: Okt = tomOkt();
vi.mock("@/klient/okt/kontekst", () => ({
  useOkt: () => okt,
  useOktDispatch: () => vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const S1 = "Vi var to på kassa i julehandelen, og jeg tok køen mens kollegaen hentet varer.";
const S2 = "Jeg fordelte oppgavene i gruppa og satte opp ukentlige møter.";
const S3 = "På lageret lærte jeg opp to nye vikarer.";

/** Posisjonene til `del` i `tekst`. Kaster ved skrivefeil, så en rad ikke blir hull i stillhet. */
const pos = (tekst: string, del: string) => {
  const start = tekst.indexOf(del);
  if (start === -1) throw new Error(`«${del}» finnes ikke i teksten`);
  return { start, slutt: start + del.length };
};

/** K1 har ett bevis, K2 har tre, K3 har ingen. */
function oktMedTabell(): Okt {
  return {
    ...tomOkt(),
    modus: "ekte",
    logg: [svar("S1", S1), svar("S2", S2), svar("S3", S3)],
    erfaringer: [
      erfaring("E1", { tittel: "Butikkjobb" }),
      erfaring("E2", { tittel: "Gruppeoppgave i markedsføring" }),
    ],
    krav: [
      { id: "K1", tekst: "Kundekontakt under tidspress" },
      { id: "K2", tekst: "Samarbeid i team" },
      { id: "K3", tekst: "Erfaring med Excel" },
    ],
    bevistabell: [
      {
        kravId: "K1",
        bevis: [{ erfaringId: "E1", svarId: "S1", ...pos(S1, "jeg tok køen") }],
        refleksjonsforslag: "",
      },
      {
        kravId: "K2",
        bevis: [
          { erfaringId: "E2", svarId: "S2", ...pos(S2, "Jeg fordelte oppgavene i gruppa") },
          { erfaringId: "E1", svarId: "S3", ...pos(S3, "lærte jeg opp to nye vikarer") },
          { erfaringId: "E2", svarId: "S2", ...pos(S2, "satte opp ukentlige møter") },
        ],
        refleksjonsforslag: "",
      },
      { kravId: "K3", bevis: [], refleksjonsforslag: "Tenk på: regneark?" },
    ],
  };
}

const vis = () => renderToString(<Bevistabellflate />);
const rader = (html: string) => [...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((t) => t[1]);
const sitater = (html: string) =>
  [...html.matchAll(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/g)].map((t) => t[1]);
const tekst = (html: string) => html.replace(/<[^>]+>/g, "").replace(/<!-- -->/g, "");

describe("Bevistabellflate – dekket rad (UX-DR11, UX-DR13)", () => {
  it("viser én rad per krav i øktens rekkefølge", () => {
    okt = oktMedTabell();
    const html = vis();
    expect(html).toContain("Dette har du å vise til");
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(rader(html).map((r) => tekst(r).split(/Dekket|Ikke dekket ennå/)[0])).toEqual([
      "Kundekontakt under tidspress",
      "Samarbeid i team",
      "Erfaring med Excel",
    ]);
  });

  it("dekket rad har merket «Dekket», grønn venstrestrek og erfaringsnavnene", () => {
    okt = oktMedTabell();
    const [k1, k2] = rader(vis());
    for (const rad of [k1, k2]) expect(tekst(rad)).toContain("Dekket");
    expect(tekst(k1)).toContain("Fra: Butikkjobb");
    expect(tekst(k2)).toContain("Fra: Gruppeoppgave i markedsføring, Butikkjobb");
    expect(vis()).toMatch(/<li class="[^"]*\bborder-l-4\b[^"]*\bborder-l-primary\b/);
  });

  it("sitatet klippes ut av loggen og står i blockquote som «Ditt svar: …»", () => {
    okt = oktMedTabell();
    const [forste] = sitater(rader(vis())[0]);
    expect(tekst(forste)).toBe("Ditt svar: «jeg tok køen»");
    expect(forste).toMatch(/<span class="sr-only">Ditt svar: <\/span>/);
    expect(forste).toMatch(/<span aria-hidden="true">«<\/span>/);
    expect(vis()).toMatch(/<blockquote class="[^"]*\btype-quote\b[^"]*\bitalic\b/);
  });

  it("ett bevis gir ingen «+N bevis til»; tre bevis gir ett sitat og «+2 bevis til»", () => {
    okt = oktMedTabell();
    const [k1, k2] = rader(vis());
    expect(k1).not.toContain("bevis til");
    expect(sitater(k2)).toHaveLength(1);
    expect(tekst(sitater(k2)[0])).toContain("Jeg fordelte oppgavene i gruppa");
    const knapp = [...k2.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].find((k) =>
      tekst(k[1]).includes("bevis til"),
    );
    expect(knapp && tekst(knapp[1])).toBe("+2 bevis til");
    expect(knapp?.[0]).toContain('aria-expanded="false"');
  });

  it("krav uten bevis vises med «Ikke dekket ennå» og uten sitat", () => {
    okt = oktMedTabell();
    const k3 = rader(vis())[2];
    expect(tekst(k3)).toContain("Ikke dekket ennå");
    expect(k3).not.toContain("<blockquote");
    expect(tekst(k3)).not.toContain("Dekket");
  });

  it("viser aldri modellens streng: bevis som ikke kan klippes ut, gir hull", () => {
    okt = {
      ...oktMedTabell(),
      bevistabell: [
        {
          kravId: "K1",
          bevis: [{ erfaringId: "E1", svarId: "S9", start: 0, slutt: 5 }],
          refleksjonsforslag: "",
        },
      ],
    };
    const html = vis();
    expect(html).not.toContain("<blockquote");
    expect(rader(html).every((r) => tekst(r).includes("Ikke dekket ennå"))).toBe(true);
  });
});

describe("Bevistabellflate – hull-rad (UX-DR12, story 3.5)", () => {
  /**
   * `<li …>` for raden med kravteksten som `h2`, inkludert starttaggen. Radene
   * har ingen nestede lister, så første `</li>` avslutter raden.
   */
  const radMed = (html: string, kravtekst: string) => {
    const treff = [...html.matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)].find((t) =>
      new RegExp(`<h2\\b[^>]*>${kravtekst}</h2>`).test(t[0]),
    );
    if (!treff) throw new Error(`Fant ikke raden «${kravtekst}»`);
    return treff[0];
  };

  it("har sandtone-flate, stiplet gap-border og gap-foreground", () => {
    okt = oktMedTabell();
    const k3 = radMed(vis(), "Erfaring med Excel");
    const klasser = k3.match(/^<li\b[^>]*\bclass="([^"]*)"/)?.[1].split(/\s+/) ?? [];
    expect(klasser).toEqual(
      expect.arrayContaining([
        "bg-gap",
        "border-dashed",
        "border-gap-border",
        "text-gap-foreground",
      ]),
    );
    expect(klasser).not.toContain("bg-card");
  });

  it("merket «Ikke dekket ennå» har kant i gap-border og tekst i gap-foreground", () => {
    okt = oktMedTabell();
    const merke = radMed(vis(), "Erfaring med Excel").match(
      /<span class="([^"]*)">Ikke dekket ennå<\/span>/,
    );
    const klasser = merke?.[1].split(/\s+/) ?? [];
    expect(klasser).toEqual(
      expect.arrayContaining(["border", "border-gap-border", "text-gap-foreground"]),
    );
    expect(klasser).not.toEqual(expect.arrayContaining(["bg-muted"]));
    expect(klasser).not.toEqual(expect.arrayContaining(["text-muted-foreground"]));
  });

  it("krav uten rad i bevistabellen vises som hull med STANDARD_REFLEKSJON", () => {
    const start = oktMedTabell();
    okt = { ...start, bevistabell: start.bevistabell!.filter((r) => r.kravId !== "K3") };
    const k3 = radMed(vis(), "Erfaring med Excel");
    expect(tekst(k3)).toContain("Ikke dekket ennå");
    expect(tekst(k3)).toContain(STANDARD_REFLEKSJON);
  });

  it("viser modellens refleksjonsforslag ordrett", () => {
    okt = oktMedTabell();
    expect(tekst(radMed(vis(), "Erfaring med Excel"))).toContain("Tenk på: regneark?");
  });

  it("viser STANDARD_REFLEKSJON når modellen ikke ga forslag", () => {
    const start = oktMedTabell();
    okt = {
      ...start,
      bevistabell: start.bevistabell!.map((r) =>
        r.kravId === "K3" ? { ...r, refleksjonsforslag: "" } : r,
      ),
    };
    expect(tekst(radMed(vis(), "Erfaring med Excel"))).toContain(STANDARD_REFLEKSJON);
  });

  it("er nøytral: ingen ikoner, varselfarger, destructive eller knapper", () => {
    okt = oktMedTabell();
    const k3 = radMed(vis(), "Erfaring med Excel");
    expect(k3).not.toMatch(/<svg|<img|<button|role="alert"|aria-live="assertive"|⚠/);
    expect(k3).not.toMatch(
      /\b(?:bg|text|border|ring|fill|stroke|outline)-(?:red|orange|amber|rose|yellow)-|\[#|destructive|warning|bg-covered/,
    );
  });

  it("dekkede rader viser ikke refleksjonsforslag", () => {
    const start = oktMedTabell();
    okt = {
      ...start,
      bevistabell: start.bevistabell!.map((r) => ({ ...r, refleksjonsforslag: "Tenk på: X?" })),
    };
    const html = vis();
    expect(tekst(radMed(html, "Kundekontakt under tidspress"))).not.toContain("Tenk på");
    expect(tekst(radMed(html, "Samarbeid i team"))).not.toContain("Tenk på");
  });
});

describe("Bevistabellflate – «Vis i samtalen» (UX-DR14, story 3.4)", () => {
  const knapper = (html: string) =>
    [...html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((k) => tekst(k[1]));

  it("står ved det viste sitatet på hver dekket rad, ikke på hull-rader", () => {
    okt = oktMedTabell();
    const [k1, k2, k3] = rader(vis());
    expect(knapper(k1)).toEqual(["Vis i samtalen"]);
    expect(knapper(k2)).toEqual(["Vis i samtalen", "+2 bevis til"]);
    expect(knapper(k3)).toEqual([]);
  });

  it("er en knapp med link-stil som åpner en dialog", () => {
    okt = oktMedTabell();
    const lenke = rader(vis())[0].match(/<button\b[^>]*>Vis i samtalen<\/button>/)?.[0] ?? "";
    expect(lenke).toMatch(/\btext-primary\b/);
    expect(lenke).toContain('aria-haspopup="dialog"');
  });
});

describe("Bevistabellflate – «Eksporter» (FR-8, story 4.2)", () => {
  const knappetekster = (html: string) =>
    [...html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((k) => tekst(k[1]));
  /** Knappene i bunnen, etter listen med rader. */
  const bunnknapper = (html: string) => {
    const deler = html.split("</ul>");
    expect(deler.length).toBeGreaterThan(1);
    return knappetekster(deler.at(-1)!);
  };

  it("ferdig tabell: «Tilbake» og så «Eksporter», som åpner en dialog", () => {
    okt = oktMedTabell();
    const html = vis();
    expect(bunnknapper(html)).toEqual(["Tilbake", "Eksporter"]);
    const eksporter = html.match(/<button\b[^>]*>Eksporter<\/button>/)?.[0] ?? "";
    expect(eksporter).toContain('aria-haspopup="dialog"');
    expect(eksporter).toMatch(/\bbg-primary\b/);
  });

  it("vises også når ingen krav er dekket", () => {
    okt = {
      ...oktMedTabell(),
      bevistabell: ["K1", "K2", "K3"].map((kravId) => ({ kravId, bevis: [], refleksjonsforslag: "" })),
    };
    expect(bunnknapper(vis())).toContain("Eksporter");
  });

  it("vises ikke mens tabellen bygges", () => {
    okt = { ...oktMedTabell(), bevistabell: null };
    expect(knappetekster(vis())).not.toContain("Eksporter");
  });

  it("vises ikke når det ikke finnes krav", () => {
    for (const krav of [null, []]) {
      okt = { ...oktMedTabell(), krav, bevistabell: null };
      expect(knappetekster(vis())).not.toContain("Eksporter");
    }
  });
});

describe("Bevistabellflate – andre tilstander", () => {
  it("venter: «Kobler krav til erfaringene dine …» i statusregionen, ingen rader", () => {
    okt = { ...oktMedTabell(), bevistabell: null };
    const html = vis();
    expect(html).toMatch(new RegExp(`<p role="status"[^>]*>${KOBLER_KRAV}</p>`));
    expect(html).not.toContain("<ul");
  });

  it("venter: skjelettrader skjult for skjermleseren, animert bare med motion-safe (story 3.8)", () => {
    okt = { ...oktMedTabell(), bevistabell: null };
    const html = vis();
    expect(html).toMatch(
      /<div aria-hidden="true"[^>]*>(<div class="[^"]*motion-safe:animate-pulse[^"]*"><\/div>){3}<\/div>/,
    );
    expect(html).not.toMatch(/\sanimate-pulse/);
  });

  it("tabell og uten krav: ingen skjelettrader", () => {
    okt = oktMedTabell();
    expect(vis()).not.toContain("animate-pulse");
    okt = { ...oktMedTabell(), krav: [], bevistabell: null };
    expect(vis()).not.toContain("animate-pulse");
  });

  it("alle krav er hull: overskriften endres, uten sitater og uten «Sitatene er dine egne ord»", () => {
    okt = {
      ...oktMedTabell(),
      bevistabell: [
        { kravId: "K1", bevis: [], refleksjonsforslag: "Tenk på et eksempel" },
        { kravId: "K2", bevis: [], refleksjonsforslag: "" },
        { kravId: "K3", bevis: [], refleksjonsforslag: "Tenk på: regneark?" },
      ],
    };
    const html = vis();
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain(OVERSKRIFT_INGEN_DEKKET);
    expect(html).not.toContain(OVERSKRIFT_BEVIS);
    expect(html).not.toContain("Sitatene er dine egne ord");
    expect(rader(html)).toHaveLength(3);
    expect(html).toContain("Tenk på et eksempel");
    expect(html).toContain(STANDARD_REFLEKSJON);
  });

  it("minst ett krav er dekket: vanlig overskrift og forklaring", () => {
    okt = oktMedTabell();
    const html = vis();
    expect(html).toContain(OVERSKRIFT_BEVIS);
    expect(html).not.toContain(OVERSKRIFT_INGEN_DEKKET);
    expect(html).toContain("Sitatene er dine egne ord");
  });

  it("tabell: statusregionen kunngjør at tabellen er klar", () => {
    okt = oktMedTabell();
    expect(vis()).toMatch(/<p role="status" class="sr-only">Bevistabellen er klar.<\/p>/);
  });

  it("uten krav: forklaring og «Tilbake» som eneste knapp", () => {
    for (const krav of [null, []]) {
      okt = { ...oktMedTabell(), krav, bevistabell: null };
      const html = vis();
      expect(html).toContain("Dette har du å vise til");
      expect(html).toContain(INGEN_KRAV_A_KOBLE);
      expect(html).not.toContain("<ul");
      const knapper = [...html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)];
      expect(knapper.map((k) => tekst(k[1]))).toEqual(["Tilbake"]);
    }
  });

  it("endret annonse etter bygget tabell gir krav = null og ingen gamle rader (AD-14)", () => {
    okt = oktReducer(oktMedTabell(), { type: "settAnnonse", tekst: "Ny annonse" });
    const html = vis();
    expect(html).not.toContain("Kundekontakt under tidspress");
    expect(html).toContain(INGEN_KRAV_A_KOBLE);
  });

  it("rettet erfaring etter bygget tabell gir venter uten gamle sitater (AD-14)", () => {
    okt = oktReducer(oktMedTabell(), {
      type: "leggTilRettelse",
      erfaringId: "E1",
      felt: "rolle",
      tekst: "Ny",
    });
    const html = vis();
    expect(html).toContain(KOBLER_KRAV);
    expect(html).not.toContain("<blockquote");
  });
});
