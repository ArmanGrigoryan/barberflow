import "dotenv/config";
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  workers: 1,
  use: { baseURL: "http://localhost:3111", trace: "retain-on-failure" },
  webServer: { command: "npx next start -p 3111", url: "http://localhost:3111/en", reuseExistingServer: true, timeout: 60_000 },
});
