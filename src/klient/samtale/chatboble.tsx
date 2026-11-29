import { cn } from "@/lib/utils";
import type { Melding } from "./melding";

/** Skjult avsender, så skjermleser vet hvem som snakker (plassering og farge alene sier ikke det). */
const AVSENDER: Record<Melding["rolle"], string> = {
  assistent: "Erfaringsgruven:",
  student: "Du:",
};

/** Etiketten på svaret et bevis bygger på («Vis i samtalen», story 3.4). */
export const MARKERT_ETIKETT = "Ditt svar, brukt som bevis";

type ChatbobleProps = {
  melding: Melding;
  /**
   * Markerer svaret et bevis bygger på (`transcript-highlight`, story 3.4):
   * `covered`-flate, etikett og `tabIndex=-1`, så fokus kan flyttes hit. Bare
   * studentsvar kan markeres (AD-5); for assistentmeldinger ignoreres den.
   */
  markert?: boolean;
};

/**
 * Chatboble (DESIGN.md Components). Assistent: venstrejustert, `card` med kant.
 * Student: høyrejustert, `muted` uten kant. Begge `rounded-lg` og `chat-body`.
 */
export function Chatboble({ melding, markert = false }: ChatbobleProps) {
  const erAssistent = melding.rolle === "assistent";
  const erMarkert = markert && !erAssistent;
  return (
    <div
      id={`logg-${melding.id}`}
      data-rolle={melding.rolle}
      data-markert={erMarkert || undefined}
      tabIndex={erMarkert ? -1 : undefined}
      className={cn(
        "type-chat-body max-w-[80%] rounded-lg px-4 py-3 break-words whitespace-pre-wrap",
        erAssistent
          ? "self-start border border-border bg-card text-card-foreground"
          : // Fokus flyttes hit med kode, så ringen vises på focus. Ring i primary for 3:1 mot covered.
            erMarkert
            ? "self-end bg-covered text-covered-foreground outline-none focus:ring-3 focus:ring-primary"
            : "self-end bg-muted text-foreground",
      )}
    >
      {erMarkert ? (
        <span className="mb-1 block text-sm font-semibold">
          {MARKERT_ETIKETT}
          <span className="sr-only">: </span>
        </span>
      ) : (
        <span className="sr-only">{AVSENDER[melding.rolle]} </span>
      )}
      {melding.tekst}
    </div>
  );
}
