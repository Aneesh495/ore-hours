import { performance } from "node:perf_hooks";
import { mkdirSync } from "node:fs";
import { fixtures, recovery } from "./campaign.js";
import { differential } from "./differential.js";
import { balance } from "./balance.js";
import { writeChart } from "./chart.js";
import { root, put, source, manifest, git } from "./provenance.js";
import { encode } from "../src/rules.js";
if (git("status", "--porcelain", "--untracked-files=no"))
  throw Error("Commit tracked changes before acceptance.");
const started = performance.now();
const timings = {};
function measure(name, run) {
  const time = performance.now();
  const result = run();
  timings[name] = Math.round(performance.now() - time);
  console.log(name, timings[name] + " ms");
  return result;
}
mkdirSync(root, { recursive: true });
const diff = measure("intervals", differential);
const lab = measure("balance", balance);
const records = measure("fixtures", fixtures);
const failures = measure("recovery", recovery);
const inputs = source();
put("source.json", inputs);
put("intervals.json", diff);
put("balance.json", lab);
put("fixtures.json", records);
put("recovery.json", failures);
writeChart(lab);
put("run.json", {
  version: 1,
  sha: inputs.revision,
  platform: process.platform,
  architecture: process.arch,
  node: process.version,
  timings,
  elapsedMs: Math.round(performance.now() - started),
  peakKiB: process.resourceUsage().maxRSS,
  open: [
    "Blinded human playtest unavailable",
    "Physical controller untested",
    "Audio listening review unavailable",
    "Flagship source and history floors unmet",
  ],
});
const paths = [
  "run.json",
  "source.json",
  "intervals.json",
  "balance.json",
  "fixtures.json",
  "balance.svg",
  "recovery.json",
];
put("manifest.json", manifest(paths));
console.log(
  encode({
    sha: inputs.revision,
    intervals: diff.total,
    policies: lab.byRoute,
    year: records.year.final.time,
    yearSkips: records.year.skips,
  }),
);
