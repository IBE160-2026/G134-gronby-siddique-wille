"use client";

import { useMemo } from "react";

import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { LoggOppforing } from "@/kjerne/okt";
import { useOkt } from "@/klient/okt/kontekst";
import { tilMeldinger } from "@/klient/samtale/api";
import { Chatlogg } from "@/klient/samtale/chatlogg";

export const VIS_I_SAMTALEN = "Vis i samtalen";
export const SHEET_TITTEL = "Fra samtalen";
export const bevisFor = (kravtekst: string) => `Bevis for: ${kravtekst}`;

type Props = { svarId: string; kravtekst: string };

/**
 * «Vis i samtalen» (FR-6, UX-DR14): åpner `Sheet` fra høyre med hele
 * samtaleloggen, rullet til svaret beviset bygger på, som er markert og får
 * fokus. `Esc` lukker, og base-ui gir fokus tilbake til denne lenken. Hver
 * lenke har sin egen `Sheet`, så bare én er åpen om gangen.
 */
export function VisISamtalen({ svarId, kravtekst }: Props) {
  const { logg } = useOkt();

  return (
    <Sheet>
      <SheetTrigger
        className={buttonVariants({ variant: "link", className: "self-start px-0 font-semibold" })}
      >
        {VIS_I_SAMTALEN}
      </SheetTrigger>
      <SheetContent
        side="right"
        // Variantklassene (data-[side=right]:…) vinner over vanlige klasser,
        // så bredden overstyres med samme variant.
        className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        // Fokus til det markerte svaret. Er ID-en ikke et svar (AD-5), brukes
        // base-ui sin standard i stedet.
        initialFocus={() =>
          (erSvarILogg(logg, svarId) &&
            document.querySelector<HTMLElement>(
              `[data-slot="sheet-content"] #logg-${CSS.escape(svarId)}`,
            )) ||
          true
        }
      >
        <SheetHeader className="pr-12">
          {/* `type-display-sm` på et indre element, fordi `text-base` i
              SheetTitle kommer senere i CSS-en og ville vunnet. */}
          <SheetTitle>
            <span className="type-display-sm">{SHEET_TITTEL}</span>
          </SheetTitle>
          <SheetDescription>{bevisFor(kravtekst)}</SheetDescription>
        </SheetHeader>
        <Samtaleutdrag logg={logg} svarId={svarId} />
      </SheetContent>
    </Sheet>
  );
}

/** Bare svar kan siteres og markeres (AD-5). */
function erSvarILogg(logg: readonly LoggOppforing[], svarId: string): boolean {
  return logg.some((o) => o.type === "svar" && o.id === svarId);
}

/**
 * Innholdet i `Sheet`: hele loggen (spørsmål og svar, ikke rettelser) med
 * gjenbrukt `Chatlogg`, der bare svaret `svarId` er markert. Egen komponent så
 * den kan testes uten portal.
 */
export function Samtaleutdrag({
  logg,
  svarId,
}: {
  logg: readonly LoggOppforing[];
  svarId: string;
}) {
  const meldinger = useMemo(() => tilMeldinger(logg), [logg]);
  const erSvar = erSvarILogg(logg, svarId);
  return (
    <Chatlogg
      meldinger={meldinger}
      venter={false}
      markert={erSvar ? svarId : undefined}
      className="min-h-0 flex-1 px-4 pb-4"
    />
  );
}
