import type { Metadata } from "next";

import { Bevistabellflate } from "@/klient/bevistabell/bevistabellflate";

/** Egen sidetittel per steg (WCAG 2.4.2). */
export const metadata: Metadata = { title: "Bevistabell – Erfaringsgruven" };

export default function BevistabellSide() {
  return <Bevistabellflate />;
}
