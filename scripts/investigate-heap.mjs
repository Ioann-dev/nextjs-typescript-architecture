// Repeatable JS-heap experiments for the /tasks page (headless Chromium, forced GC before
// every reading). Interactions are driven from inside the page so Playwright's own
// element handles cannot retain DOM nodes and distort the result.
//
//   pnpm build && pnpm start -p 3100
//   node scripts/investigate-heap.mjs [baseUrl] [iterations] [runs]
//   node scripts/investigate-heap.mjs [baseUrl] 300 1 --snapshot   (adds a heap-snapshot diff)
//   node scripts/investigate-heap.mjs [baseUrl] 1500 1 --only=1    (one experiment, long horizon)
//
// Each experiment reports heap use after a warm-up and at three checkpoints. Steady
// growth that tracks the number of iterations, and survives GC, is what a leak looks like;
// growth that flattens is caching or allocator behaviour.
import { chromium } from "@playwright/test";

const baseUrl = process.argv[2] ?? "http://localhost:3100";
const iterations = Number(process.argv[3] ?? 300);
const runs = Number(process.argv[4] ?? 2);
const wantSnapshot = process.argv.includes("--snapshot");
const snapshotOnly = process.argv.includes("--snapshot-only");

/** One user-like cycle, executed inside the page. */
const cycles = {
  idle: () => new Promise((resolve) => setTimeout(resolve, 280)),
  "filter + paginate": async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const select = [...document.querySelectorAll("select")].find(
      (s) => s.labels?.[0]?.textContent === "Status",
    );
    const setter = Object.getOwnPropertyDescriptor(
      HTMLSelectElement.prototype,
      "value",
    ).set;
    const choose = async (value) => {
      setter.call(select, value);
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await wait(70);
    };
    const click = async (text) => {
      [...document.querySelectorAll("button")]
        .find((b) => b.textContent === text)
        ?.click();
      await wait(70);
    };
    await choose("done");
    await choose("all");
    await click("Next");
    await click("Previous");
  },
  "dialog open/close": async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    [...document.querySelectorAll("button")]
      .find((b) => b.textContent === "New task")
      ?.click();
    await wait(90);
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await wait(90);
  },
};

const experiments = [
  { name: "idle page (no interaction)", cycle: "idle" },
  { name: "filter + paginate, history.pushState", cycle: "filter + paginate" },
  {
    name: "filter + paginate, pushState swapped for replaceState",
    cycle: "filter + paginate",
    noHistory: true,
  },
  { name: "dialog open/close only", cycle: "dialog open/close" },
];

const median = (values) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const browser = await chromium.launch({ args: ["--js-flags=--expose-gc"] });

async function newSession(experiment) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  if (experiment.noHistory) {
    // Same code path, but no new history entry per navigation.
    await page.addInitScript(() => {
      history.pushState = history.replaceState.bind(history);
    });
  }
  await page.goto(`${baseUrl}/tasks`, { waitUntil: "networkidle" });
  return { page, cdp, context };
}

async function heapKB({ cdp }) {
  for (let i = 0; i < 3; i += 1) await cdp.send("HeapProfiler.collectGarbage");
  const { metrics } = await cdp.send("Performance.getMetrics");
  return Math.round(
    metrics.find((metric) => metric.name === "JSHeapUsedSize").value / 1024,
  );
}

async function runCycles(session, experiment, count) {
  const source = cycles[experiment.cycle].toString();
  await session.page.evaluate(
    async ({ source, count }) => {
      const cycle = new Function(`return (${source})`)();
      for (let i = 0; i < count; i += 1) await cycle();
    },
    { source, count },
  );
}

async function takeSnapshot(session) {
  for (let i = 0; i < 3; i += 1) await session.cdp.send("HeapProfiler.collectGarbage");
  let json = "";
  const onChunk = (event) => (json += event.chunk);
  session.cdp.on("HeapProfiler.addHeapSnapshotChunk", onChunk);
  await session.cdp.send("HeapProfiler.takeHeapSnapshot", { reportProgress: false });
  session.cdp.off("HeapProfiler.addHeapSnapshotChunk", onChunk);
  return JSON.parse(json);
}

/** Counts and sizes of live objects, grouped by (type, constructor/name). */
function summarise(snapshot) {
  const { node_fields: fields, node_types: types } = snapshot.snapshot.meta;
  const stride = fields.length;
  const typeIndex = fields.indexOf("type");
  const nameIndex = fields.indexOf("name");
  const sizeIndex = fields.indexOf("self_size");
  const groups = new Map();
  for (let offset = 0; offset < snapshot.nodes.length; offset += stride) {
    const type = types[0][snapshot.nodes[offset + typeIndex]];
    if (
      ![
        "object",
        "closure",
        "array",
        "string",
        "native",
        "regexp",
        "concatenated string",
        "sliced string",
      ].includes(type)
    )
      continue;
    const name = snapshot.strings[snapshot.nodes[offset + nameIndex]];
    const key = `${type}: ${type === "string" || type === "concatenated string" || type === "sliced string" ? "(strings)" : name.slice(0, 60)}`;
    const group = groups.get(key) ?? { count: 0, bytes: 0 };
    group.count += 1;
    group.bytes += snapshot.nodes[offset + sizeIndex];
    groups.set(key, group);
  }
  return groups;
}

const WARMUP = 20;
const checkpoints = [
  Math.round(iterations / 3),
  Math.round((2 * iterations) / 3),
  iterations,
];
const rows = [];

const only = process.argv.find((arg) => arg.startsWith("--only="))?.slice(7);
for (const experiment of snapshotOnly
  ? []
  : experiments.filter((_, index) => only === undefined || String(index) === only)) {
  const perRun = [];
  for (let run = 0; run < runs; run += 1) {
    const session = await newSession(experiment);
    await runCycles(session, experiment, WARMUP);
    const readings = [await heapKB(session)];
    let done = 0;
    for (const checkpoint of checkpoints) {
      await runCycles(session, experiment, checkpoint - done);
      done = checkpoint;
      readings.push(await heapKB(session));
    }
    perRun.push(readings);
    await session.context.close();
  }
  const column = (index) => median(perRun.map((readings) => readings[index]));
  const start = column(0);
  rows.push({
    experiment: experiment.name,
    "after warm-up (KB)": start,
    [`+${checkpoints[0]} it`]: column(1) - start,
    [`+${checkpoints[1]} it`]: column(2) - start,
    [`+${checkpoints[2]} it`]: column(3) - start,
    [`KB per 100 it (last third)`]: Math.round(
      ((column(3) - column(2)) / (checkpoints[2] - checkpoints[1])) * 100,
    ),
  });
}
console.log(
  `\nHeap growth after forced GC (KB), median of ${runs} run(s), ${WARMUP} warm-up iterations discarded:`,
);
if (!snapshotOnly) console.table(rows);

if (wantSnapshot || snapshotOnly) {
  const experiment = experiments[1];
  const session = await newSession(experiment);
  await runCycles(session, experiment, WARMUP);
  const before = summarise(await takeSnapshot(session));
  await runCycles(session, experiment, iterations);
  const after = summarise(await takeSnapshot(session));
  const diff = [...after.entries()]
    .map(([key, value]) => ({
      key,
      count: value.count - (before.get(key)?.count ?? 0),
      KB: Math.round((value.bytes - (before.get(key)?.bytes ?? 0)) / 1024),
    }))
    .filter((row) => row.KB > 5 || row.count > 50)
    .sort((a, b) => b.KB - a.KB)
    .slice(0, 15);
  console.log(
    `\nLargest growth by object group after ${iterations} extra iterations (heap snapshots, post-GC):`,
  );
  console.table(diff);
  const total =
    [...after.values()].reduce((sum, g) => sum + g.bytes, 0) -
    [...before.values()].reduce((sum, g) => sum + g.bytes, 0);
  console.log(
    `Total live bytes change across the groups: ${Math.round(total / 1024)} KB`,
  );
  await session.context.close();
}
await browser.close();
