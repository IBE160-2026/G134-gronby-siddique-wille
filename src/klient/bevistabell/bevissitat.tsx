/**
 * Bevissitat (UX-DR13, DESIGN.md `evidence-quote`): studentens egne ord i
 * serif-kursiv med 3px venstrestrek i `quote-mark` og «». Kursiven hører til
 * denne komponenten, ikke til `type-quote`. Skjermleseren hører «Ditt svar: …»,
 * og anførselstegnene leses ikke opp.
 *
 * `sitat` skal alltid være klippet ut av loggen med `start`/`slutt` (AD-6).
 */
export function Bevissitat({ sitat }: { sitat: string }) {
  return (
    <blockquote className="type-quote border-l-[3px] border-quote-mark pl-4 italic break-words">
      <p>
        <span className="sr-only">Ditt svar: </span>
        <span aria-hidden="true">«</span>
        {sitat}
        <span aria-hidden="true">»</span>
      </p>
    </blockquote>
  );
}
