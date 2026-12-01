"use client";

import { buttonVariants } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DEKKET, flereBevisTekst, type Kravrad } from "@/kjerne/bevistabell";

import { Bevissitat } from "./bevissitat";
import { VisISamtalen } from "./visisamtalen";

type Dekket = Extract<Kravrad, { status: "dekket" }>;

/**
 * Kravrad dekket (UX-DR11, DESIGN.md `requirement-row-covered`): hvitt kort
 * med 1px kant og 4px venstrestrek i `primary`, merket «Dekket», kravteksten,
 * erfaringsnavnene og ett bevissitat. Flere bevis ligger bak «+N bevis til».
 */
export function KravradDekket({ rad }: { rad: Dekket }) {
  const [forste, ...resten] = rad.bevis;

  return (
    <li className="flex flex-col gap-3 rounded-md border border-l-4 border-border border-l-primary bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-semibold">{rad.kravtekst}</h2>
        <span className="rounded-full bg-covered px-2.5 py-0.5 text-sm font-semibold text-covered-foreground">
          {DEKKET}
        </span>
      </div>
      <p className="text-sm text-muted-foreground">Fra: {rad.erfaringsnavn.join(", ")}</p>
      <Bevissitat sitat={forste.sitat} />
      <VisISamtalen svarId={forste.svarId} kravtekst={rad.kravtekst} />

      {resten.length > 0 && (
        <Collapsible className="flex flex-col gap-3">
          <CollapsibleTrigger
            className={buttonVariants({
              variant: "link",
              className: "self-start px-0 font-semibold",
            })}
          >
            {flereBevisTekst(resten.length)}
          </CollapsibleTrigger>
          <CollapsibleContent className="flex flex-col gap-4">
            {resten.map((bevis, i) => (
              // Rekkefølgen er fast for en bygget tabell, så indeksen gjør nøkkelen unik.
              <div key={`${bevis.erfaringId}-${bevis.svarId}-${i}`} className="flex flex-col gap-2">
                <p className="text-sm text-muted-foreground">Fra: {bevis.erfaringsnavn}</p>
                <Bevissitat sitat={bevis.sitat} />
                <VisISamtalen svarId={bevis.svarId} kravtekst={rad.kravtekst} />
              </div>
            ))}
          </CollapsibleContent>
        </Collapsible>
      )}
    </li>
  );
}
