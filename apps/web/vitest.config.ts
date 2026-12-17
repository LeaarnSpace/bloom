import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The same "@/" paths as tsconfig.json.
  resolve: { alias: { "@/": fileURLToPath(new URL("./", import.meta.url)) } },
  test: { include: ["events/lib/**/*.test.ts", "activities/lib/**/*.test.ts", "site/lib/**/*.test.ts"] },
});
