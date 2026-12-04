// JV-2: Vitest setup (unit tests run in Node, without a browser or database)
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Vite 8 reads the "@/*" alias from tsconfig.json itself, so no extra plugin is needed
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
  },
});
