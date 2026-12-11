// JV-2 (2.2): API tests. Real HTTP requests to the compiled app, which runs against jarvis_test.
// Run with `npm run test:api` (it builds first). `npm test` stays fast and needs no database.
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["tests/api/**/*.test.ts"],
    globalSetup: ["tests/api/globalSetup.ts"],
    setupFiles: ["tests/api/setup.ts"],
    // A request goes through the app and the database: slower than a unit test
    testTimeout: 20_000,
  },
});
