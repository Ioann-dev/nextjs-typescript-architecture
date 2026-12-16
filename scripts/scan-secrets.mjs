// Scans for committed secrets and publication-hygiene problems in:
//   1. every file that would be published (tracked, or untracked but not git-ignored), and
//   2. the added lines of EVERY commit in the full history, on all branches.
//
//   node scripts/scan-secrets.mjs            exit 1 if a secret is found
//   node scripts/scan-secrets.mjs --strict   also exit 1 on hygiene findings
//
// This is a regular-expression scanner, not a replacement for a maintained tool such as
// gitleaks or trufflehog (which also use entropy analysis and provider verification).
// It never prints a matched value, only the rule, the file and the commit.
import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const strict = process.argv.includes("--strict");

/** Real-credential formats. A match here is treated as a secret. */
const secretRules = [
  ["AWS access key id", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ["GitHub token", /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b/],
  ["GitHub fine-grained token", /\bgithub_pat_[A-Za-z0-9_]{50,}\b/],
  [
    "Private key block",
    /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY-----/,
  ],
  ["Slack token", /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/],
  ["Stripe live key", /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["npm token", /\bnpm_[A-Za-z0-9]{36}\b/],
  [
    "JSON Web Token",
    /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
  ],
  ["Credentials in a URL", /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@'"]+:[^\s/@'"]{3,}@[^\s'"]+/i],
  ["npm auth token", /_authToken\s*=\s*\S{8,}/],
  [
    "Hard-coded secret assignment",
    /\b(?:secret|passw(?:or)?d|token|api[_-]?key|private[_-]?key)\b["']?\s*[:=]\s*["'][^"'\s$<{][^"'\s]{11,}["']/i,
  ],
];

/** File names that should never be committed. */
const forbiddenNames = [
  [/(^|\/)\.env(\.(?!example$)[^/]+)?$/, "environment file"],
  [/\.(pem|key|p12|pfx|jks|keystore)$/i, "key or certificate file"],
  [/(^|\/)id_(rsa|dsa|ecdsa|ed25519)$/, "SSH private key"],
  [/(^|\/)\.npmrc$/, ".npmrc (may contain a registry token)"],
];

/** Publication hygiene: not credentials, but things a public repo should not expose. */
const hygieneRules = [
  [
    "personal filesystem path",
    /(?:\/Users\/|\/home\/|C:\\Users\\)(?!runner\b|node\b|app\b|user\b|\$|<|\.\.\.|name\b)[A-Za-z0-9._-]+/,
  ],
  // `.env.local` is a filename, not a host, hence the `env` exclusion.
  ["local machine hostname", /\b(?!env\b)[\w-]+\.(?:fritz\.box|local|lan|home)\b/i],
];

/** Text that is intentionally synthetic. Add an entry (with a reason) rather than weakening a rule. */
const allowlist = [
  // A deliberately fake value used to assert that parseEnv does not echo rejected input.
  /TOKEN: "synthetic-value"/,
];

const secretFindings = [];
const hygieneFindings = [];

function scanLine(line, location) {
  for (const [rule, pattern] of secretRules) {
    if (pattern.test(line) && !allowlist.some((entry) => entry.test(line))) {
      secretFindings.push({ rule, ...location });
    }
  }
  for (const [rule, pattern] of hygieneRules) {
    if (pattern.test(line)) hygieneFindings.push({ rule, ...location });
  }
}

// ---- 1. The files that would be published
const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], {
  encoding: "utf8",
  maxBuffer: 1 << 28,
})
  .split("\0")
  .filter(Boolean);
for (const file of files) {
  for (const [pattern, label] of forbiddenNames) {
    if (pattern.test(file))
      secretFindings.push({
        rule: `forbidden file: ${label}`,
        where: "working tree",
        file,
      });
  }
  if (/pnpm-lock\.yaml$|\.(png|jpe?g|webp|ico|woff2?)$/i.test(file)) continue;
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  text
    .split("\n")
    .forEach((line, index) =>
      scanLine(line, { where: "working tree", file, line: index + 1 }),
    );
}

// ---- 2. Full history: names of every file ever added, then the added lines of every commit
const everAdded = execFileSync(
  "git",
  ["log", "--all", "--diff-filter=A", "--name-only", "--pretty=format:"],
  {
    encoding: "utf8",
    maxBuffer: 1 << 28,
  },
)
  .split("\n")
  .filter(Boolean);
for (const file of new Set(everAdded)) {
  for (const [pattern, label] of forbiddenNames) {
    if (pattern.test(file))
      secretFindings.push({
        rule: `forbidden file in history: ${label}`,
        where: "history",
        file,
      });
  }
}

const commitCount = Number(
  execFileSync("git", ["rev-list", "--all", "--count"], { encoding: "utf8" }),
);
await new Promise((resolve, reject) => {
  const log = spawn(
    "git",
    ["log", "--all", "-p", "--no-color", "--pretty=format:@@COMMIT %h", "-U0"],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  let commit = "?";
  let file = "?";
  let buffer = "";
  const handle = (line) => {
    if (line.startsWith("@@COMMIT ")) commit = line.slice(9);
    else if (line.startsWith("+++ b/")) file = line.slice(6);
    else if (line.startsWith("+") && !line.startsWith("+++")) {
      if (/pnpm-lock\.yaml$|\.(png|jpe?g|webp|ico)$/i.test(file)) return;
      scanLine(line.slice(1), { where: `commit ${commit}`, file });
    }
  };
  log.stdout.setEncoding("utf8");
  log.stdout.on("data", (chunk) => {
    buffer += chunk;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    lines.forEach(handle);
  });
  log.on("close", (code) => {
    if (buffer) handle(buffer);
    if (code === 0) resolve();
    else reject(new Error(`git log exited with ${code}`));
  });
});

const unique = (findings) => [
  ...new Map(findings.map((f) => [`${f.rule}|${f.where}|${f.file}`, f])).values(),
];
const show = (findings) =>
  findings.forEach((f) =>
    console.log(`  - ${f.rule}: ${f.file}${f.line ? `:${f.line}` : ""} (${f.where})`),
  );

console.log(
  `Scanned ${files.length} publishable files and the added lines of ${commitCount} commits (all branches).`,
);
const secrets = unique(secretFindings);
const hygiene = unique(hygieneFindings);
if (hygiene.length > 0) {
  console.log(`\nPublication hygiene findings (${hygiene.length}):`);
  show(hygiene);
}
if (secrets.length > 0) {
  console.error(`\nPOSSIBLE SECRETS (${secrets.length}):`);
  secrets.forEach((f) =>
    console.error(`  - ${f.rule}: ${f.file}${f.line ? `:${f.line}` : ""} (${f.where})`),
  );
  process.exit(1);
}
console.log(secrets.length === 0 ? "\nNo secrets found." : "");
if (strict && hygiene.length > 0) process.exit(1);
