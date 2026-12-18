import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3481",
    channel: process.platform === "win32" ? "chrome" : undefined,
  },
  webServer: {
    command: "npm run start -- -H 127.0.0.1 -p 3481",
    url: "http://127.0.0.1:3481",
    env: { DATABASE_URL: "", APP_URL: "", AUTH_SECRET: "" },
  },
});
