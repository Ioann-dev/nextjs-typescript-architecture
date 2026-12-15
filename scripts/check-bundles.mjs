// Fails if the *client* build output contains anything that must stay on the server.
// Usage: pnpm build && node scripts/check-bundles.mjs
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("../.next/static/", import.meta.url).pathname;

/** Server-only identifiers, server env names and seed data that must never reach the browser. */
const forbidden = [
  ["server env var", /\bAPP_ENV\b/],
  ["server env var", /\bLOG_LEVEL\b/],
  ["server-only store", /__demoTaskStore/],
  ["server-only store", /createSeedTasks/],
  ["server-only marker", /server-only/],
  ["seed data", /Draft the release checklist/],
  ["seed data", /Archive stale branches/],
  ["server module", /task-store/],
  ["secret-looking value", /BEGIN (RSA |EC )?PRIVATE KEY/],
];

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

const problems = [];
let scanned = 0;
for await (const file of walk(root)) {
  const name = file.slice(root.length);
  if (name.endsWith(".map")) problems.push(`source map shipped to the client: ${name}`);
  if (!/\.(js|css|html)$/.test(name)) continue;
  scanned += 1;
  const text = await readFile(file, "utf8");
  for (const [label, pattern] of forbidden) {
    if (pattern.test(text)) problems.push(`${label} (${pattern}) found in ${name}`);
  }
}

if (scanned === 0) {
  console.error("No client assets found. Run `pnpm build` first.");
  process.exit(2);
}
if (problems.length > 0) {
  console.error(`Client bundle check FAILED:\n - ${problems.join("\n - ")}`);
  process.exit(1);
}
console.log(
  `Client bundle check passed: ${scanned} assets scanned, no server-only content, no source maps.`,
);
