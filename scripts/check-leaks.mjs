// Repeats user interactions many times, then forces garbage collection and compares
// DOM nodes, event listeners and JS heap with a warmed-up baseline. A leak shows up as
// steady growth. Informational, machine-dependent and not run in CI.
// Usage: pnpm build && pnpm start -p 3100   then   node scripts/check-leaks.mjs [baseUrl] [iterations]
import { chromium } from "@playwright/test";

const baseUrl = process.argv[2] ?? "http://localhost:3100";
const iterations = Number(process.argv[3] ?? 60);

const browser = await chromium.launch({ args: ["--js-flags=--expose-gc"] });
const page = await (await browser.newContext()).newPage();
const cdp = await page.context().newCDPSession(page);
await cdp.send("Performance.enable");

async function snapshot() {
  await cdp.send("HeapProfiler.collectGarbage");
  await cdp.send("HeapProfiler.collectGarbage");
  const { metrics } = await cdp.send("Performance.getMetrics");
  const get = (name) => metrics.find((metric) => metric.name === name)?.value ?? 0;
  return {
    // Elements actually in the document: must return to the same count in the same UI state.
    attachedElements: await page.evaluate(() => document.querySelectorAll("*").length),
    listeners: get("JSEventListeners"),
    heapKB: Math.round(get("JSHeapUsedSize") / 1024),
    // Includes detached nodes awaiting collection, so it fluctuates with GC timing. Informational.
    rawNodes: get("Nodes"),
  };
}

async function interact() {
  await page.getByRole("button", { name: "New task" }).first().click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });

  await page.getByLabel("Status", { exact: true }).selectOption("done");
  await page.getByLabel("Status", { exact: true }).selectOption("all");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Previous" }).click();
  await page.getByRole("searchbox", { name: "Search" }).fill("a");
  await page.getByRole("searchbox", { name: "Search" }).fill("");
  await page.waitForLoadState("networkidle");
}

await page.goto(`${baseUrl}/tasks`, { waitUntil: "networkidle" });
for (let index = 0; index < 10; index += 1) await interact(); // warm-up: caches, lazy chunks
const before = await snapshot();
for (let index = 0; index < iterations; index += 1) await interact();
const after = await snapshot();
await browser.close();

const growth = (a, b) => (a === 0 ? 0 : ((b - a) / a) * 100);
const rows = Object.keys(before).map((key) => ({
  metric: key,
  before: before[key],
  after: after[key],
  "growth %": Math.round(growth(before[key], after[key]) * 10) / 10,
}));
console.table(rows);

// Generous thresholds: the aim is to catch unbounded growth, not to certify zero allocation.
const limits = { attachedElements: 2, listeners: 10, heapKB: 25 }; // % growth; rawNodes is not enforced
for (const key of Object.keys(limits)) {
  if (!rows.some((row) => row.metric === key))
    throw new Error(`Limit set for unknown metric "${key}"`);
}
const failed = rows.filter(
  (row) => row.metric in limits && row["growth %"] > limits[row.metric],
);
if (failed.length > 0) {
  console.error(
    `Possible leak after ${iterations} iterations: ${failed.map((row) => row.metric).join(", ")}`,
  );
  process.exit(1);
}
console.log(
  `No unbounded growth after ${iterations} iterations (limits: ${JSON.stringify(limits)} % growth).`,
);
