import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import * as prettier from "prettier";

const eventName = process.env.EVENT_NAME;
const baseSha =
  eventName === "pull_request"
    ? process.env.PR_BASE_SHA
    : process.env.PUSH_BASE_SHA;
const headSha = process.env.HEAD_SHA;

if (!baseSha || !headSha || /^0+$/.test(baseSha)) {
  console.error("Unable to determine the base/head commit for the formatting check.");
  process.exit(1);
}

function git(args, options = {}) {
  return execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...options,
  });
}

const changedPaths = git([
  "diff",
  "--name-only",
  "--diff-filter=ACMR",
  baseSha,
  headSha,
])
  .split("\n")
  .filter(Boolean);

const sourceFiles = changedPaths.filter(
  (file) =>
    (/^(app|components)\/.+\.tsx?$/.test(file) ||
      /^lib\/.+\.ts$/.test(file)) &&
    !file.includes("\\"),
);

if (sourceFiles.length === 0) {
  console.log("No changed TypeScript/TSX source files require formatting validation.");
  process.exit(0);
}

let failures = 0;
let legacyDebt = 0;

for (const file of sourceFiles) {
  let current;
  try {
    current = readFileSync(file, "utf8");
  } catch {
    continue;
  }

  const config = (await prettier.resolveConfig(file)) ?? {};
  const currentFormatted = await prettier.check(current, {
    ...config,
    filepath: file,
  });

  if (currentFormatted) {
    console.log("Formatted:", file);
    continue;
  }

  let baseline;
  try {
    baseline = git(["show", `${baseSha}:${file}`]);
  } catch {
    baseline = null;
  }

  if (baseline === null) {
    console.error("New file is not Prettier-formatted:", file);
    failures += 1;
    continue;
  }

  const baselineFormatted = await prettier.check(baseline, {
    ...config,
    filepath: file,
  });

  if (!baselineFormatted) {
    console.log("Existing formatting debt, not introduced by this change:", file);
    legacyDebt += 1;
    continue;
  }

  console.error("Formatting regression introduced by this change:", file);
  failures += 1;
}

console.log(
  `Formatting result: ${sourceFiles.length} changed source file(s), ${legacyDebt} pre-existing formatting issue(s), ${failures} new issue(s).`,
);

if (failures > 0) {
  process.exit(1);
}
