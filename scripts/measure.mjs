// Measures real-browser load behaviour of a running production server (Chromium).
// Usage: pnpm build && pnpm start -p 3100   then   node scripts/measure.mjs [baseUrl] [runs]
// Numbers are indicative only: they depend on the machine, and the server runs locally.
import { chromium } from "@playwright/test";

const baseUrl = process.argv[2] ?? "http://localhost:3100";
const runs = Number(process.argv[3] ?? 7);
const routes = ["/", "/components", "/tasks"];

const median = (values) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
const kb = (bytes) => Math.round((bytes / 1024) * 10) / 10;

async function measureOnce(browser, route) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  // Next prefetches linked routes, which would pull other routes' chunks into the
  // totals. Abort prefetches so each route is measured on its own cost.
  await context.route("**/*", (route) =>
    route.request().headers()["next-router-prefetch"] ? route.abort() : route.continue(),
  );
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");

  const pending = new Map();
  let scriptBytes = 0;
  let scriptCount = 0;
  let apiRequests = 0;
  cdp.on("Network.responseReceived", (event) => pending.set(event.requestId, event.type));
  cdp.on("Network.loadingFinished", (event) => {
    if (pending.get(event.requestId) === "Script") {
      scriptBytes += event.encodedDataLength;
      scriptCount += 1;
    }
  });
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/tasks")) apiRequests += 1;
  });

  await page.addInitScript(() => {
    window.__lcp = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });

  await page.goto(`${baseUrl}${route}`, { waitUntil: "commit" });
  let contentReady = null;
  if (route === "/tasks") {
    // Time (from navigation start) until the first task row exists in the DOM.
    const handle = await page.waitForFunction(
      () => (document.querySelector("tbody tr") ? performance.now() : false),
      undefined,
      { polling: "raf" },
    );
    contentReady = await handle.jsonValue();
  }
  await page.waitForLoadState("networkidle");

  const timing = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const fcp = performance.getEntriesByName("first-contentful-paint")[0];
    return {
      ttfb: nav.responseStart,
      fcp: fcp?.startTime ?? 0,
      lcp: window.__lcp,
      domInteractive: nav.domInteractive,
    };
  });
  const rowsAtLoad = await page.locator("tbody tr").count();
  await context.close();
  return { scriptBytes, scriptCount, apiRequests, rowsAtLoad, contentReady, ...timing };
}

const browser = await chromium.launch();
const results = {};
for (const route of routes) {
  const samples = [];
  for (let index = 0; index < runs + 1; index += 1) {
    const sample = await measureOnce(browser, route);
    if (index > 0) samples.push(sample); // first run warms the server; discard it
  }
  results[route] = {
    "initial JS (kB, compressed)": kb(median(samples.map((s) => s.scriptBytes))),
    "JS files": median(samples.map((s) => s.scriptCount)),
    "/api/tasks requests on load": median(samples.map((s) => s.apiRequests)),
    "TTFB (ms)": Math.round(median(samples.map((s) => s.ttfb))),
    "FCP (ms)": Math.round(median(samples.map((s) => s.fcp))),
    "LCP (ms)": Math.round(median(samples.map((s) => s.lcp))),
    ...(route === "/tasks"
      ? {
          "task rows in DOM at (ms)": Math.round(
            median(samples.map((s) => s.contentReady ?? 0)),
          ),
        }
      : {}),
  };
}
await browser.close();
console.log(JSON.stringify({ runs, results }, null, 2));
