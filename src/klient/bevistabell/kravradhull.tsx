import { IKKE_DEKKET, type Kravrad } from "@/kjerne/bevistabell";

type Hull = Extract<Kravrad, { status: "hull" }>;

/**
 * PLASSHOLDER til story 3.5 (UX-DR12): enkel rad med kravtekst og «Ikke dekket
 * ennå». Story 3.5 legger til `gap`-flate, stiplet `gap-border`,
 * refleksjonsforslaget og `STANDARD_REFLEKSJON` når forslaget mangler.
 */
export function KravradHull({ rad }: { rad: Hull }) {
  return (
    <li className="flex flex-col gap-3 rounded-md border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-semibold">{rad.kravtekst}</h2>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-sm font-semibold text-muted-foreground">
          {IKKE_DEKKET}
        </span>
      </div>
    </li>
  );
}
