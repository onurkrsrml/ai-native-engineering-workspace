import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "../../tests/e2e",
  workers: 1,
  timeout: 560000,
  globalTimeout: 600000,
  retries: 0,
  use: {
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    reducedMotion: "reduce",
    ignoreHTTPSErrors: true,
  },
});
