import { defineConfig } from "vitest/config";

const config = defineConfig({
  test: {
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules", "dist", "tests/browser"],
    coverage: {
      provider: "v8",
      include: ["server/**/*.ts", "shared/**/*.ts", "client/src/**/*.{ts,tsx}"],
      exclude: ["**/*.test.*"],
      thresholds: {
        // C-22: PURE and STATE.
        "server/conversion/**": { lines: 90 },
        "server/session/**": { lines: 90 },
        "client/src/files/*.ts": { lines: 90 },
      },
    },
  },
});

export default config;
