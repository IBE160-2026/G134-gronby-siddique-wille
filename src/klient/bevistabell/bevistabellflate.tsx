"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  INGEN_KRAV_A_KOBLE,
  KOBLER_KRAV,
  bevisoverskrift,
  bevistabelltilstand,
  ingenDekket,
  kravrader,
  type Bevistabelltilstand,
} from "@/kjerne/bevistabell";
import { Eksportdialog } from "@/klient/eksport/eksportdialog";
import { useOkt, useOktDispatch } from "@/klient/okt/kontekst";
import type { Steg } from "@/klient/skall/steg";

import { lagBevisForesporsel, sendBevis } from "./api";
import { KravradDekket } from "./kravraddekket";
import { KravradHull } from "./kravradhull";

const KRAV: Steg = "krav";

/** Én feiltoast om gangen; et nytt forsøk fjerner den forrige. */
const FEIL_TOAST = "bevis-feil";
const FEILTEKST = "Noe gikk galt. Prøv igjen.";

const SKJELETTRADER = 3;

/** Statusregionen: venting, feil mens den venter, og resultatet. */
function statustekst(tilstand: Bevistabelltilstand, feilet: boolean): string {
  if (tilstand === "venter") return feilet ? FEILTEKST : KOBLER_KRAV;
  return tilstand === "tabell" ? "Bevistabellen er klar." : "";
}

/**
 * Bevistabell (FR-5, FR-6, UX-DR11, UX-DR13): krav for krav, dekket med
 * bevissitat eller hull. Når kravene finnes og tabellen mangler, hentes den
 * fra `/api/bevis` og lagres med `settBevistabell` (AD-14 forkaster et svar
 * fra en eldre versjon).
 */
export function Bevistabellflate() {
  const okt = useOkt();
  const dispatch = useOktDispatch();
  const router = useRouter();
  const tilstand = bevistabelltilstand(okt);
  const [forsok, setForsok] = useState(0);
  const [feilet, setFeilet] = useState(false);
  const { modus, versjon, krav, erfaringer, logg } = okt;

  // Avhenger bare av det forespørselen bygger på, så andre endringer i økten
  // (f.eks. «Vis i samtalen» i 3.4) ikke avbryter og sender kallet på nytt.
  // «Prøv igjen» øker `forsok`. StrictMode avbryter det første kallet, og
  // bare det andre teller.
  useEffect(() => {
    if (tilstand !== "venter" || modus === null || krav === null) return;
    const kontroller = new AbortController();
    const foresporsel = lagBevisForesporsel({ modus, versjon, krav, erfaringer, logg });
    void sendBevis(foresporsel, dispatch, { signal: kontroller.signal }).then((resultat) => {
      if (resultat.ok || resultat.kode === "avbrutt") return;
      setFeilet(true);
      toast.error(FEILTEKST, {
        id: FEIL_TOAST,
        duration: Infinity,
        action: {
          label: "Prøv igjen",
          onClick: () => {
            setFeilet(false);
            setForsok((n) => n + 1);
          },
        },
      });
    });
    return () => {
      kontroller.abort();
      toast.dismiss(FEIL_TOAST);
    };
  }, [tilstand, modus, versjon, krav, erfaringer, logg, dispatch, forsok]);

  function proevIgjen() {
    setFeilet(false);
    setForsok((n) => n + 1);
  }

  const rader = kravrader(okt);
  const harTabell = tilstand === "tabell";
  const ingenDekketTabell = harTabell && ingenDekket(rader);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-column-max flex-col gap-section-gap px-4 py-6 md:px-6 md:py-10">
        <div className="flex flex-col gap-2">
          <h1 className="type-display-sm">{bevisoverskrift(rader)}</h1>
          {harTabell && !ingenDekketTabell && (
            <p className="text-muted-foreground">Sitatene er dine egne ord fra samtalen.</p>
          )}
        </div>

        {/* Alltid i DOM-en, så venting, feil og resultat kunngjøres. */}
        <p role="status" className={tilstand === "venter" ? "text-muted-foreground" : "sr-only"}>
          {statustekst(tilstand, feilet)}
        </p>

        {tilstand === "venter" && !feilet && (
          <div
            aria-hidden="true"
            className="flex flex-col gap-3 rounded-md border border-border bg-card p-5"
          >
            {Array.from({ length: SKJELETTRADER }, (_, i) => (
              <div key={i} className="h-5 rounded-sm bg-muted motion-safe:animate-pulse" />
            ))}
          </div>
        )}

        {harTabell && (
          <ul className="flex flex-col gap-3">
            {rader.map((rad) =>
              rad.status === "dekket" ? (
                <KravradDekket key={rad.kravId} rad={rad} />
              ) : (
                <KravradHull key={rad.kravId} rad={rad} />
              ),
            )}
          </ul>
        )}

        {tilstand === "ingen-krav" && (
          <div className="rounded-md border border-border bg-card p-5">
            <p>{INGEN_KRAV_A_KOBLE}</p>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2.5">
          <Button
            size="lg"
            variant={tilstand === "ingen-krav" ? "default" : "outline"}
            onClick={() => router.push(`/${KRAV}`)}
          >
            Tilbake
          </Button>
          {/* Eksporten krever en ferdig tabell, også når ingen krav er dekket. */}
          {harTabell && <Eksportdialog />}
          {tilstand === "venter" && feilet && (
            <Button size="lg" onClick={proevIgjen}>
              Prøv igjen
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
