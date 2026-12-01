"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { antallFangede } from "@/kjerne/fanget";
import { MAAL_ERFARINGER } from "@/kjerne/regler";
import { useOkt } from "@/klient/okt/kontekst";

import { Sidepanel } from "./sidepanel";

/** «2 av 3 · Vis erfaringer». Over målet står bare antallet. */
export function stripetekst(antall: number): string {
  const teller = antall > MAAL_ERFARINGER ? `${antall}` : `${antall} av ${MAAL_ERFARINGER}`;
  return `${teller} · Vis erfaringer`;
}

const STRIPE = "w-full justify-start rounded-none border-b border-border px-4 py-3 text-sm md:px-6";

/**
 * Erfaringene når det ikke er plass til sidepanelet ved siden av chatten
 * (UX-DR20, EXPERIENCE.md Responsive & Platform). Skjules fra `lg`, der
 * `Sidepanel` står i en egen kolonne.
 *
 * - `md` (768–1023px): sammenleggbar stripe over chatten.
 * - under `md`: samme stripe åpner en `Sheet` nedenfra.
 *
 * Bare layout: leser økten, dispatcher ingenting. Kun én av variantene er synlig
 * om gangen (`display: none` tar den andre ut av tilgjengelighetstreet).
 */
export function Erfaringsstripe() {
  const tekst = stripetekst(antallFangede(useOkt()));
  const [sheetApen, setSheetApen] = useState(false);

  // Sheet-en gjelder bare under `md`. Når skjermen vokser forbi `md` (rotasjon,
  // vindusendring) lukkes den, så den ikke blir stående åpen og fange fokus
  // utenfor den skjulte utløseren.
  useEffect(() => {
    const md = window.matchMedia("(min-width: 768px)");
    const lukk = () => {
      if (md.matches) setSheetApen(false);
    };
    md.addEventListener("change", lukk);
    return () => md.removeEventListener("change", lukk);
  }, []);

  return (
    <div className="shrink-0 lg:hidden">
      <Collapsible className="hidden md:block">
        <CollapsibleTrigger render={<Button variant="ghost" className={STRIPE} />}>
          {tekst}
        </CollapsibleTrigger>
        <CollapsibleContent className="max-h-64 overflow-y-auto border-b border-border px-6">
          <Sidepanel className="h-auto overflow-visible" />
        </CollapsibleContent>
      </Collapsible>

      <Sheet open={sheetApen} onOpenChange={setSheetApen}>
        <SheetTrigger render={<Button variant="ghost" className={`${STRIPE} md:hidden`} />}>
          {tekst}
        </SheetTrigger>
        <SheetContent side="bottom" className="max-h-[80dvh]">
          <SheetHeader>
            <SheetTitle>Erfaringer</SheetTitle>
            <SheetDescription className="sr-only">
              Erfaringene du har fortalt om så langt.
            </SheetDescription>
          </SheetHeader>
          <Sidepanel className="min-h-0 px-4" />
        </SheetContent>
      </Sheet>
    </div>
  );
}
