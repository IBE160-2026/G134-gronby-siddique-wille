import type { Metadata } from "next";

import { Annonsesteg } from "@/klient/annonse/annonsesteg";
import { lesDemoAnnonse } from "@/server/demoannonse";

export const metadata: Metadata = { title: "Annonse – Erfaringsgruven" };

// Annonsen leses ved hver forespørsel, så siden ikke avhenger av filen ved bygging.
export const dynamic = "force-dynamic";

export default async function AnnonseSide() {
  return <Annonsesteg demoAnnonse={await lesDemoAnnonse()} />;
}
