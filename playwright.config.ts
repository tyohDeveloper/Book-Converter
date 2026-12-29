import { defineConfig, devices } from "@playwright/test";

const port = "5199";

const config = defineConfig({
  testDir: "tests/browser",
  workers: 1,
  forbidOnly: true,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://127.0.0.1:${port}`,
    testIdAttribute: "data-testid",
  },
  webServer: {
    command: "node server/main.ts",
    port: Number(port),
    env: { PORT: port, BOOK_CONVERTER_TEMP: "test-results/temporary" },
  },
});

export default config;
