import { readFileSync } from "node:fs";
import path from "node:path";

import type { BevisForesporsel, BevisModellSvar, Erfaring, LoggOppforing } from "@/kjerne/skjema";

const testsett = path.join(process.cwd(), "fixtures", "testsett-a");
const les = (fil: string) => JSON.parse(readFileSync(path.join(testsett, fil), "utf8"));

type StudentFelt = { tekst: string; kilder: string[] };
type Student = {
  samtale: { id: string; sporsmal: string; svar: string }[];
  erfaringer: { id: string; tittel: string; rolle: StudentFelt; handling: StudentFelt; resultat: StudentFelt }[];
};

/** Det lagrede bevissvaret (`demo/bevis.json`), uvalidert. */
export const lesDemoBevis = (): BevisModellSvar => les("demo/bevis.json");

/** Mias logg: spørsmål og svar S1–S13 i rekkefølge, fra `student.json`. */
export function studentLogg(): LoggOppforing[] {
  const student: Student = les("student.json");
  return student.samtale.flatMap((s, i): LoggOppforing[] => [
    { type: "sporsmal", id: `A${i + 1}`, tekst: s.sporsmal, gjelder: null },
    { type: "svar", id: s.id, tekst: s.svar },
  ]);
}

/** Mias tre fangede erfaringer E1–E3 fra `student.json`. */
export function studentErfaringer(): Erfaring[] {
  const student: Student = les("student.json");
  const felt = (f: StudentFelt) => ({ ...f, rettetAvStudent: false });
  return student.erfaringer.map((e) => ({
    id: e.id,
    tittel: e.tittel,
    tittelRettetAvStudent: false,
    rolle: felt(e.rolle),
    handling: felt(e.handling),
    resultat: felt(e.resultat),
  }));
}

/** `/api/bevis`-forespørsel i demomodus for testsett A, med K1–K5 fra fasiten. */
export function demoBevisForesporsel(): BevisForesporsel {
  const fasit: { krav: { id: string; krav: string }[] } = les("fasit.json");
  return {
    modus: "demo",
    versjon: 0,
    krav: fasit.krav.map((k) => ({ id: k.id, tekst: k.krav })),
    erfaringer: studentErfaringer(),
    logg: studentLogg(),
  };
}
