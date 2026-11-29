import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

/** Testannonse A, som annonsefeltet er låst til i demomodus (AD-10, AD-11). */
export function demoAnnonseFil(): string {
  return path.join(process.cwd(), "fixtures", "testsett-a", "annonse-a.md");
}

/**
 * Leser testannonse A. Mangler filen, feiler kallet høyt: det er feilkonfigurasjon,
 * ikke noe studenten kan rette.
 */
export async function lesDemoAnnonse(fil: string = demoAnnonseFil()): Promise<string> {
  return readFile(fil, "utf8");
}
