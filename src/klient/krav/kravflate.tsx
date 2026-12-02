"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  IKKE_STARTET,
  INGEN_KRAV,
  KRAV_FEILTEKST,
  kravkunngjoring,
  kravlistetilstand,
} from "@/kjerne/kravliste";
import { lagKravForesporsel, sendKrav } from "@/klient/annonse/api";
import { useOkt, useOktDispatch } from "@/klient/okt/kontekst";
import type { Steg } from "@/klient/skall/steg";

const ANNONSE: Steg = "annonse";
/** Bevistabell-siden (story 3.3) bygger tabellen når den åpnes. */
const BEVISTABELL: Steg = "bevistabell";

const SKJELETTRADER = 4;

/** Én feiltoast om gangen; et nytt forsøk fjerner den forrige. */
const FEIL_TOAST = "krav-feil";

/**
 * Krav (FR-4, UX-DR10): kravene fra kravuttrekket som en nummerert,
 * skrivebeskyttet liste, med «Bygg bevistabell» og «Tilbake». Når annonsen er
 * lagret og kravene mangler, sendes `/api/krav` herfra og svaret lagres med
 * `settKrav` (AD-14 forkaster et svar fra en eldre annonse). Feiler kallet,
 * vises en toast med «Prøv igjen». Annonseteksten ligger urørt i økten.
 */
export function Kravflate() {
  const okt = useOkt();
  const dispatch = useOktDispatch();
  const router = useRouter();
  const tilstand = kravlistetilstand(okt);
  const harKrav = tilstand === "liste";
  const [forsok, setForsok] = useState(0);
  const [feilet, setFeilet] = useState(false);
  const { modus, versjon, annonse } = okt;

  // Avhenger bare av det forespørselen bygger på. «Prøv igjen» øker `forsok`.
  // StrictMode avbryter det første kallet, og bare det andre teller.
  useEffect(() => {
    if (tilstand !== "venter" || modus === null) return;
    const kontroller = new AbortController();
    const foresporsel = lagKravForesporsel({ modus, versjon, annonse });
    void sendKrav(foresporsel, dispatch, { signal: kontroller.signal }).then((resultat) => {
      if (resultat.ok || resultat.kode === "avbrutt") return;
      setFeilet(true);
      toast.error(KRAV_FEILTEKST, {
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
  }, [tilstand, modus, versjon, annonse, dispatch, forsok]);

  function proevIgjen() {
    setFeilet(false);
    setForsok((n) => n + 1);
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-column-max flex-col gap-section-gap px-4 py-6 md:px-6 md:py-10">
        <div className="flex flex-col gap-2">
          <h1 className="type-display-sm">Krav</h1>
          {harKrav && (
            <p className="text-muted-foreground">
              Dette er kravene vi fant i annonsen. Sjekk at de stemmer før du bygger bevistabellen.
            </p>
          )}
        </div>

        {/* Alltid i DOM-en, så både «Leser annonsen …» og resultatet kunngjøres
            når de dukker opp. Bare venteteksten er synlig. */}
        <p role="status" className={tilstand === "venter" ? "text-muted-foreground" : "sr-only"}>
          {tilstand === "venter" && feilet ? KRAV_FEILTEKST : kravkunngjoring(tilstand, okt.krav?.length ?? 0)}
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

        {harKrav && (
          <ol className="flex list-decimal flex-col gap-3 rounded-md border border-border bg-card py-5 pr-5 pl-10">
            {okt.krav?.map((krav) => (
              <li key={krav.id} className="pl-1">
                {krav.tekst}
              </li>
            ))}
          </ol>
        )}

        {(tilstand === "tom" || tilstand === "ikke-startet") && (
          <div className="rounded-md border border-border bg-card p-5">
            <p>{tilstand === "tom" ? INGEN_KRAV : IKKE_STARTET}</p>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2.5">
          <Button
            size="lg"
            variant={harKrav ? "outline" : "default"}
            onClick={() => router.push(`/${ANNONSE}`)}
          >
            Tilbake
          </Button>
          {tilstand === "venter" && feilet && (
            <Button size="lg" onClick={proevIgjen}>
              Prøv igjen
            </Button>
          )}
          {harKrav && (
            <Button size="lg" onClick={() => router.push(`/${BEVISTABELL}`)}>
              Bygg bevistabell
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
