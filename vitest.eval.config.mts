import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Egen, valgfri suite for evalueringstester mot den ekte modellen (story 5.3, NFR4).
// `npm test` kjører ikke disse. Kjør dem med `npm run eval` og en gyldig ANTHROPIC_API_KEY.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/eval/**/*.eval.ts"],
    testTimeout: 90_000,
  },
});
