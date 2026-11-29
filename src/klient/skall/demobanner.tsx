import { DEMOBANNER } from "./tekster";

/**
 * Demobanner (UX-DR17): smal stripe øverst på alle flater i demomodus. Kan
 * ikke lukkes, og har ingen interaktive elementer.
 */
export function Demobanner() {
  return (
    <div
      role="note"
      className="border-b border-border bg-muted px-8 py-2 text-center text-sm text-foreground"
    >
      {DEMOBANNER}
    </div>
  );
}
