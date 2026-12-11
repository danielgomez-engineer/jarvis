// JV-2: Vitest setup (unit tests run in Node, without a browser or database)
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  // Vite 8 reads the "@/*" alias from tsconfig.json itself, so no extra plugin is needed
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    // JV-2 (2.2): the API tests need the app and jarvis_test: they run with `npm run test:api`
    exclude: [...configDefaults.exclude, "tests/api/**"],
    // JV-2 (1.7): `npm run test:coverage` fails if one of these files drops below 80 %.
    // Only the logic that has unit tests: add a file here when its tests are written.
    coverage: {
      provider: "v8",
      include: [
        "components/board/sortTasks.ts",
        "lib/dates/week.ts",
        "lib/tasks/days.ts",
        "lib/validations/**/*.ts",
        "lib/i18n/traslate.ts",
        "lib/i18n/highlight.tsx",
        "lib/ui/useSequentialSaves.ts",
        "tests/support/testDatabase.ts",
      ],
      exclude: ["**/*.test.{ts,tsx}"],
      reporter: ["text", "html"],
      thresholds: {
        perFile: true,
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
});
