"use client";

import { useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { lagEksport } from "@/kjerne/eksport";
import { useOkt } from "@/klient/okt/kontekst";

import { eksportfilnavn, kopierTekst, kopiutfall, lastNedTekst, nesteStatus } from "./handlinger";

export const EKSPORTER = "Eksporter";
export const DIALOG_TITTEL = "Eksport";
export const DIALOG_BESKRIVELSE =
  "Krav, bevis i dine egne ord og erfaringene dine som ren tekst. Kopier den, eller last den ned.";
export const FORHANDSVISNING = "Forhåndsvisning";
export const KOPIER = "Kopier";
export const LAST_NED = "Last ned .txt";

/** Én kopitoast om gangen; et nytt klikk erstatter den forrige. */
const KOPI_TOAST = "eksport-kopi";

/**
 * «Eksporter» på Bevistabell (FR-8, UX-DR16): åpner `Dialog` med
 * forhåndsvisningen fra `lagEksport`. Formatet eies av kjernen.
 */
export function Eksportdialog() {
  return (
    <Dialog>
      <DialogTrigger className={buttonVariants({ size: "lg" })}>{EKSPORTER}</DialogTrigger>
      <DialogContent className="gap-5 sm:max-w-2xl">
        <DialogHeader className="pr-10">
          {/* `type-display-sm` på et indre element, fordi `text-base` i
              DialogTitle ellers vinner. */}
          <DialogTitle>
            <span className="block type-display-sm">{DIALOG_TITTEL}</span>
          </DialogTitle>
          <DialogDescription>{DIALOG_BESKRIVELSE}</DialogDescription>
        </DialogHeader>
        <Eksportinnhold />
      </DialogContent>
    </Dialog>
  );
}

/**
 * Leser økten bare mens dialogen er åpen (innholdet mountes ved åpning).
 * Eksportert så koblingen økt → `lagEksport` → forhåndsvisning kan testes.
 */
export function Eksportinnhold() {
  const { krav, bevistabell, erfaringer, logg } = useOkt();
  const tekst = useMemo(
    () => lagEksport({ krav, bevistabell, erfaringer, logg }),
    [krav, bevistabell, erfaringer, logg],
  );
  return <Eksportvisning tekst={tekst} />;
}

/**
 * Forhåndsvisning, «Kopier» og «Last ned .txt» for en ferdig eksporttekst.
 * Feiler kopieringen, markeres teksten så studenten kan kopiere selv
 * (UX-DR18), og nedlastingen står fortsatt som alternativ. Egen komponent så
 * den kan rendres i test uten portal.
 */
export function Eksportvisning({ tekst }: { tekst: string }) {
  const feltId = useId();
  const felt = useRef<HTMLTextAreaElement>(null);
  const [markert, setMarkert] = useState(false);
  const [status, setStatus] = useState("");

  async function kopier() {
    const { melding, feil } = kopiutfall(await kopierTekst(tekst));
    setMarkert(feil);
    setStatus((forrige) => nesteStatus(forrige, melding));
    if (!feil) {
      toast(melding, { id: KOPI_TOAST });
      return;
    }
    toast.error(melding, { id: KOPI_TOAST });
    const omrade = felt.current;
    if (!omrade) return;
    omrade.focus();
    omrade.select();
    // iOS Safari ignorerer ofte select() på et skrivebeskyttet felt.
    omrade.setSelectionRange(0, omrade.value.length);
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <label htmlFor={feltId} className="text-sm font-medium">
          {FORHANDSVISNING}
        </label>
        <Textarea
          id={feltId}
          ref={felt}
          readOnly
          value={tekst}
          data-markert={markert || undefined}
          className="h-[50vh] resize-none field-sizing-fixed whitespace-pre-wrap md:text-sm data-markert:border-primary data-markert:ring-3 data-markert:ring-primary/40"
        />
      </div>

      {/* Toasten ligger utenfor modalen og kan være skjult for skjermleser. */}
      <p role="status" className="sr-only">
        {status}
      </p>

      <DialogFooter>
        <Button variant="outline" onClick={() => lastNedTekst(tekst, eksportfilnavn(new Date()))}>
          {LAST_NED}
        </Button>
        <Button onClick={() => void kopier()}>{KOPIER}</Button>
      </DialogFooter>
    </>
  );
}
