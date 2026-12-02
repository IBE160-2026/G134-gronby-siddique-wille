import { describe, expect, it, vi } from "vitest";

import { lagEksport } from "@/kjerne/eksport";
import {
  FRIGJOR_ETTER_MS,
  KOPIERING_FEILET,
  KOPIERT,
  TXT_TYPE,
  eksportfilnavn,
  kopierTekst,
  lagTxtFil,
  kopiutfall,
  lastNedTekst,
  nesteStatus,
  type Nedlastingsmiljo,
} from "@/klient/eksport/handlinger";

import { erfaring, svar } from "../../kjerne/hjelpere";

const S1 = "Vi var to på kassa i julehandelen, og jeg tok køen.";
const utdrag = "jeg tok køen";

/** En ekte eksport med æøå, «» og linjeskift, så likheten testes på reelt innhold. */
const EKSPORT = lagEksport({
  krav: [
    { id: "K1", tekst: "Kundekontakt" },
    { id: "K2", tekst: "Erfaring med Excel" },
  ],
  bevistabell: [
    {
      kravId: "K1",
      bevis: [
        { erfaringId: "E1", svarId: "S1", start: S1.indexOf(utdrag), slutt: S1.indexOf(utdrag) + utdrag.length },
      ],
      refleksjonsforslag: "",
    },
    { kravId: "K2", bevis: [], refleksjonsforslag: "Tenk på: regneark?" },
  ],
  erfaringer: [erfaring("E1", { tittel: "Butikkjobb" })],
  logg: [svar("S1", S1)],
});

describe("tekstene (EXPERIENCE.md)", () => {
  it("bekreftelse og feilmelding har ordlyden fra UX-spesifikasjonen", () => {
    expect(KOPIERT).toBe("Kopiert. Lim inn hvor du vil.");
    expect(KOPIERING_FEILET).toBe("Kunne ikke kopiere. Marker teksten og kopier selv.");
  });
});

describe("eksportfilnavn", () => {
  it("bruker lokal dato med nuller foran og slutter på .txt", () => {
    expect(eksportfilnavn(new Date(2026, 0, 5, 23, 59))).toBe("erfaringsgruven-eksport-2026-01-05.txt");
    expect(eksportfilnavn(new Date(2026, 11, 31, 0, 0))).toBe("erfaringsgruven-eksport-2026-12-31.txt");
  });

  it("har bare filnavn-trygge tegn", () => {
    expect(eksportfilnavn(new Date(2026, 11, 1))).toMatch(/^[a-z0-9-]+\.txt$/);
  });
});

describe("lagTxtFil", () => {
  it("er ren tekst i UTF-8 med nøyaktig samme innhold som forhåndsvisningen", async () => {
    expect(EKSPORT).toContain("«jeg tok køen»");
    const fil = lagTxtFil(EKSPORT);
    expect(fil.type).toBe(TXT_TYPE);
    expect(await fil.text()).toBe(EKSPORT);
    // Ingen BOM eller andre ekstra byte.
    expect(fil.size).toBe(new TextEncoder().encode(EKSPORT).length);
  });
});

describe("kopierTekst", () => {
  it("skriver nøyaktig eksportteksten og gir «kopiert»", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    await expect(kopierTekst(EKSPORT, { writeText })).resolves.toBe("kopiert");
    expect(writeText).toHaveBeenCalledExactlyOnceWith(EKSPORT);
  });

  it("gir «feilet» når nettleseren avviser, uten å kaste", async () => {
    const writeText = vi.fn().mockRejectedValue(new DOMException("Blokkert", "NotAllowedError"));
    await expect(kopierTekst(EKSPORT, { writeText })).resolves.toBe("feilet");
  });

  it("gir «feilet» når writeText kaster synkront", async () => {
    const writeText = vi.fn(() => {
      throw new TypeError("ikke støttet");
    });
    await expect(kopierTekst(EKSPORT, { writeText })).resolves.toBe("feilet");
  });

  it("gir «feilet» når utklippstavlen mangler (f.eks. utenfor sikker kontekst)", async () => {
    await expect(kopierTekst(EKSPORT, undefined)).resolves.toBe("feilet");
    await expect(
      kopierTekst(EKSPORT, {} as unknown as Parameters<typeof kopierTekst>[1]),
    ).resolves.toBe("feilet");
  });
});

describe("kopiutfall (UX-DR18)", () => {
  it("kopiert: bekreftelsen, ingen feil og ingen markering", () => {
    expect(kopiutfall("kopiert")).toEqual({ melding: KOPIERT, feil: false });
  });

  it("feilet: feilmeldingen, og teksten skal markeres", () => {
    expect(kopiutfall("feilet")).toEqual({ melding: KOPIERING_FEILET, feil: true });
  });
});

describe("nesteStatus", () => {
  it("bytter til en ny melding uendret", () => {
    expect(nesteStatus("", KOPIERT)).toBe(KOPIERT);
    expect(nesteStatus(KOPIERT, KOPIERING_FEILET)).toBe(KOPIERING_FEILET);
  });

  it("endrer en gjentatt melding usynlig, så den kunngjøres på nytt", () => {
    const andre = nesteStatus(KOPIERT, KOPIERT);
    expect(andre).not.toBe(KOPIERT);
    expect(andre.trim()).toBe(KOPIERT);
    expect(nesteStatus(andre, KOPIERT)).toBe(KOPIERT);
  });
});

describe("lastNedTekst", () => {
  function falsktMiljo() {
    const lenke = { href: "", download: "", hidden: false, click: vi.fn(), remove: vi.fn() };
    const ventende: (() => void)[] = [];
    let blob: Blob | undefined;
    const miljo = {
      document: {
        createElement: vi.fn(() => lenke),
        body: { append: vi.fn() },
      },
      URL: {
        createObjectURL: vi.fn((b: Blob) => {
          blob = b;
          return "blob:eksport";
        }),
        revokeObjectURL: vi.fn(),
      },
      setTimeout: vi.fn((handling: () => void) => {
        ventende.push(handling);
      }),
    };
    return {
      miljo: miljo as unknown as Nedlastingsmiljo,
      lenke,
      raw: miljo,
      blob: () => blob,
      kjorVentende: () => ventende.splice(0).forEach((h) => h()),
    };
  }

  it("laster ned en .txt-fil med samme tekst via en skjult, midlertidig lenke", async () => {
    const f = falsktMiljo();
    lastNedTekst(EKSPORT, "erfaringsgruven-eksport-2026-12-01.txt", f.miljo);

    expect(f.raw.document.createElement).toHaveBeenCalledWith("a");
    expect(f.lenke.href).toBe("blob:eksport");
    expect(f.lenke.download).toBe("erfaringsgruven-eksport-2026-12-01.txt");
    expect(f.lenke.hidden).toBe(true);
    expect(f.raw.document.body.append).toHaveBeenCalledWith(f.lenke);
    expect(f.lenke.click).toHaveBeenCalledOnce();
    expect(f.lenke.remove).toHaveBeenCalledOnce();

    const blob = f.blob();
    expect(blob?.type).toBe(TXT_TYPE);
    expect(await blob?.text()).toBe(EKSPORT);
  });

  it("frigjør adressen først etter en god stund, så nedlastingen rekker å starte", () => {
    const f = falsktMiljo();
    lastNedTekst(EKSPORT, "x.txt", f.miljo);
    expect(f.raw.URL.revokeObjectURL).not.toHaveBeenCalled();
    expect(FRIGJOR_ETTER_MS).toBeGreaterThanOrEqual(10_000);
    expect(f.raw.setTimeout).toHaveBeenCalledExactlyOnceWith(expect.any(Function), FRIGJOR_ETTER_MS);
    f.kjorVentende();
    expect(f.raw.URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:eksport");
  });
});
