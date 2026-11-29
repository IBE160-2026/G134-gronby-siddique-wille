"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  INGEN_KRAV_A_KOBLE,
  KOBLER_KRAV,
  bevistabelltilstand,
  kravrader,
} from "@/kjerne/bevistabell";
import { useOkt, useOktDispatch } from "@/klient/okt/kontekst";
import type { Steg } from "@/klient/skall/steg";

import { lagBevisForesporsel, sendBevis } from "./api";
import { KravradDekket } from "./kravraddekket";
import { KravradHull } from "./kravradhull";

const KRAV: Steg = "krav";

/** Én feiltoast om gangen; et nytt forsøk fjerner den forrige. */
const FEIL_TOAST = "bevis-feil";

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

  // Kjøres på nytt bare når økten endres eller studenten trykker «Prøv igjen».
  // På denne flaten endres økten bare av svaret selv, så en feil gir ingen
  // løkke. StrictMode avbryter det første kallet, og bare det andre teller.
  useEffect(() => {
    if (tilstand !== "venter" || okt.modus === null) return;
    const kontroller = new AbortController();
    void sendBevis(lagBevisForesporsel(okt), dispatch, { signal: kontroller.signal }).then(
      (resultat) => {
        if (resultat.ok || resultat.kode === "avbrutt") return;
        toast.error("Noe gikk galt. Prøv igjen.", {
          id: FEIL_TOAST,
          duration: Infinity,
          action: { label: "Prøv igjen", onClick: () => setForsok((n) => n + 1) },
        });
      },
    );
    return () => {
      kontroller.abort();
      toast.dismiss(FEIL_TOAST);
    };
  }, [tilstand, okt, dispatch, forsok]);

  const rader = kravrader(okt);
  const harTabell = tilstand === "tabell";

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-column-max flex-col gap-section-gap px-6 py-10">
        <div className="flex flex-col gap-2">
          {/* Story 3.8: egen overskrift når alle krav er hull. */}
          <h1 className="type-display-sm">
            {harTabell ? "Dette har du å vise til" : "Bevistabell"}
          </h1>
          {harTabell && (
            <p className="text-muted-foreground">Sitatene er dine egne ord fra samtalen.</p>
          )}
        </div>

        {/* Alltid i DOM-en, så både ventingen og resultatet kunngjøres.
            PLASSHOLDER til story 3.8: Skeleton-rader under teksten. */}
        <p role="status" className={tilstand === "venter" ? "text-muted-foreground" : "sr-only"}>
          {tilstand === "venter" ? KOBLER_KRAV : harTabell ? "Bevistabellen er klar." : ""}
        </p>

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
          {/* Epic 4: «Eksporter» kommer her. */}
          <Button
            size="lg"
            variant={tilstand === "ingen-krav" ? "default" : "outline"}
            onClick={() => router.push(`/${KRAV}`)}
          >
            Tilbake
          </Button>
        </div>
      </div>
    </div>
  );
}
