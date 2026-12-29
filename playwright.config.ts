import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const port = "5199";
// Ubuntu's security profile stops Ghostscript from working outside /tmp.
const temporary = join(tmpdir(), "book-converter-browser-test");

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
    env: { PORT: port, BOOK_CONVERTER_TEMP: temporary },
  },
});

export default config;
