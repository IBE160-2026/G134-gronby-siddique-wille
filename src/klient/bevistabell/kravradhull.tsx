import { IKKE_DEKKET, type Kravrad } from "@/kjerne/bevistabell";

type Hull = Extract<Kravrad, { status: "hull" }>;

/**
 * Kravrad hull (UX-DR12, DESIGN.md `requirement-row-gap`): sandtone-flate,
 * 1px stiplet `gap-border`, tekst i `gap-foreground` og merket «Ikke dekket
 * ennå», med et refleksjonsforslag. Nøytral, ikke dømmende: ingen varselikoner,
 * ikke rødt eller oransje, og ingen handling er påkrevd (FR-7, AD-7).
 *
 * Forslaget kommer ferdig fra kjernen (`kravrader`), med `STANDARD_REFLEKSJON`
 * som reserve, så raden har ingen egen reserve.
 */
export function KravradHull({ rad }: { rad: Hull }) {
  return (
    <li className="flex flex-col gap-3 rounded-md border border-dashed border-gap-border bg-gap p-5 text-gap-foreground">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-semibold">{rad.kravtekst}</h2>
        <span className="rounded-full border border-gap-border px-2.5 py-0.5 text-sm font-semibold text-gap-foreground">
          {IKKE_DEKKET}
        </span>
      </div>
      <p className="break-words">{rad.refleksjonsforslag}</p>
    </li>
  );
}
