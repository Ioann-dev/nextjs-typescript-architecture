import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
// Point the suite at an already running server (for example the Docker container) instead
// of building and starting one: E2E_BASE_URL=http://127.0.0.1:3000 pnpm test:e2e
const externalBaseUrl = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "./e2e",
  // Tests share one in-memory server store. Each creates and cleans up its own
  // uniquely named data, so files can run in parallel.
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  // Two workers on the small shared CI runners: more would make timing-sensitive tests flaky.
  ...(process.env.CI ? { workers: 2 } : {}),
  reporter: process.env.CI ? [["list"], ["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: externalBaseUrl ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  ...(externalBaseUrl
    ? {}
    : {
        webServer: {
          // Production build: what ships is what is tested.
          command: `pnpm build && pnpm start --port ${PORT}`,
          url: `http://localhost:${PORT}`,
          reuseExistingServer: !process.env.CI,
          timeout: 180_000,
        },
      }),
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
});
