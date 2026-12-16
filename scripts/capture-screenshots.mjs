// Captures the README screenshots from a RUNNING application (real browser, real pages).
//   docker compose up -d --build        (or: pnpm build && pnpm start -p 3000)
//   node scripts/capture-screenshots.mjs [baseUrl]
// Output: docs/screenshots/*.png. Uses only the app's synthetic seed data, no cookies or
// credentials, and viewport-sized captures to keep the files small.
import { mkdir } from "node:fs/promises";

import { chromium } from "@playwright/test";

const baseUrl = process.argv[2] ?? "http://127.0.0.1:3000";
const out = new URL("../docs/screenshots/", import.meta.url).pathname;
await mkdir(out, { recursive: true });

const browser = await chromium.launch();

async function shot(name, { path, width, height, scale = 1, theme = "light", prepare }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    colorScheme: theme,
    reducedMotion: "reduce",
  });
  // Explicit theme, so the header toggle shows the selection rather than "System".
  await context.addInitScript((value) => localStorage.setItem("theme", value), theme);
  const page = await context.newPage();
  await page.goto(`${baseUrl}${path}`, { waitUntil: "networkidle" });
  if (prepare) await prepare(page);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: `${out}${name}.png`, animations: "disabled" });
  await context.close();
  console.log(`captured ${name}.png (${width}x${height}, ${theme})`);
}

const desktop = { width: 1280, height: 800 };

await shot("home", { path: "/", width: 1280, height: 520 });
await shot("components", { path: "/components", ...desktop });
await shot("tasks", { path: "/tasks", ...desktop });
await shot("tasks-dark", { path: "/tasks", ...desktop, theme: "dark" });
await shot("tasks-dialog", {
  path: "/tasks",
  ...desktop,
  prepare: async (page) => {
    await page.getByRole("button", { name: "New task" }).first().click();
    await page.getByRole("button", { name: "Create task" }).click(); // show validation state
    await page.getByRole("dialog").waitFor();
  },
});
await shot("tasks-mobile", {
  path: "/tasks",
  width: 390,
  height: 844,
  scale: 2,
  // Scroll past the intro so the filters and the horizontally scrollable table are visible.
  prepare: (page) => page.evaluate(() => window.scrollTo(0, 880)),
});

await browser.close();
