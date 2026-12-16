// Structural checks for GitHub Actions workflows. It does not replace `actionlint`
// (which understands expression and action-input types) but enforces this repository's
// security and reliability rules without running any third-party tool.
//   node scripts/check-workflows.mjs [directory]
import { readdirSync, readFileSync } from "node:fs";

import { load } from "js-yaml";

const dir = process.argv[2] ?? ".github/workflows";
let problems = 0;
const bad = (file, message) => {
  console.error(`  !! ${file}: ${message}`);
  problems += 1;
};

for (const name of readdirSync(dir).filter((file) => /\.ya?ml$/.test(file))) {
  const file = `${dir}/${name}`;
  const text = readFileSync(file, "utf8");
  let doc;
  try {
    doc = load(text);
  } catch (error) {
    bad(file, `invalid YAML: ${error.message}`);
    continue;
  }

  const jobs = doc.jobs ?? {};
  console.log(
    `${file}: ${Object.keys(jobs).length} jobs (${Object.keys(jobs).join(", ")})`,
  );

  const triggers = doc.on ?? doc[true];
  if (!triggers) bad(file, "no triggers");
  if (triggers && typeof triggers === "object" && "pull_request_target" in triggers) {
    bad(
      file,
      "pull_request_target runs with write access on untrusted code; use pull_request",
    );
  }
  if (!doc.permissions)
    bad(file, "missing top-level `permissions` (defaults may be write)");
  if (JSON.stringify(doc.permissions ?? {}).includes("write-all"))
    bad(file, "write-all permissions");
  if (!doc.concurrency) bad(file, "missing `concurrency`");

  for (const [jobName, job] of Object.entries(jobs)) {
    const reusable = typeof job.uses === "string";
    if (!reusable && !job["timeout-minutes"])
      bad(file, `job "${jobName}" has no timeout-minutes`);
    if (!reusable && !job["runs-on"]) bad(file, `job "${jobName}" has no runs-on`);
    for (const step of job.steps ?? []) {
      if (
        typeof step.uses === "string" &&
        step.uses.startsWith("actions/checkout@") &&
        step.with?.["persist-credentials"] !== false
      ) {
        bad(
          file,
          `job "${jobName}": checkout must set persist-credentials: false (no job here pushes)`,
        );
      }
    }
  }

  for (const match of text.matchAll(/^\s*-?\s*uses:\s*([^\s#]+)/gm)) {
    const ref = match[1];
    if (ref.startsWith("./")) continue;
    if (!/@[0-9a-f]{40}$/.test(ref))
      bad(file, `action not pinned to a full commit SHA: ${ref}`);
  }
  // Untrusted, attacker-controlled values must never be interpolated into a shell script.
  const injection =
    /\$\{\{\s*github\.(head_ref|event\.(issue|pull_request|comment|review|head_commit|commits)[^}]*\.(title|body|message|name|ref|label))/;
  if (injection.test(text))
    bad(file, "attacker-controllable context interpolated into a workflow expression");
}

if (problems > 0) {
  console.error(`\nWorkflow check FAILED with ${problems} problem(s).`);
  process.exit(1);
}
console.log("\nWorkflow structure checks passed.");
