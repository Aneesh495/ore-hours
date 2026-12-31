import { execFileSync } from "node:child_process";
import {
  readFileSync,
  writeFileSync,
  copyFileSync,
  mkdirSync,
  readdirSync,
  statSync,
} from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { root, get, git, sha } from "./provenance.js";
const version = JSON.parse(readFileSync("package.json", "utf8")).version;
const head = git("rev-parse", "HEAD");
const tag = "v" + version;
assert.match(tag, /^v\d+\.\d+\.\d+-preview\.\d+$/);
assert.equal(git("rev-parse", tag + "^{commit}"), head);
assert.equal(git("status", "--porcelain", "--untracked-files=no"), "");
const proof = get("verification.json");
assert.equal(proof.sha, head);
assert.equal(proof.negativeControls.length, 7);
assert.equal(proof.intervalCount, 100000);
assert.equal(proof.simulations, 2304);
assert.equal(proof.yearSeconds, 31536000);
const output = "dist/release";
mkdirSync(output, { recursive: true });
const html = "Ore-Hours.html";
const archive = "ore-hours-evidence.zip";
const trial = "Ore-Hours-Playtest.html";
const notes = "RELEASE.md";
const evidence = readdirSync(root)
  .filter((f) => /\.(json|svg|png)$/.test(f))
  .sort();
assert.equal(proof.browserCheckpoints, 37);
assert.equal(proof.browsers.reports.length, 3);
assert.equal(sha("dist/" + html), proof.browsers.game);
assert.equal(sha("dist/" + trial), proof.browsers.playtest);
for (const f of [html, trial]) copyFileSync("dist/" + f, join(output, f));
const browserList = proof.browsers.reports
  .map((b) => b.engine + " " + b.version)
  .join(", ");
execFileSync(
  "zip",
  ["-q", "-X", join(process.cwd(), output, archive), ...evidence],
  { cwd: root },
);
const summary = get("intervals.json").total;
const results = get("balance.json").byRoute;
const lines = [
  "# Ore Hours " + tag,
  "",
  "Download Ore-Hours.html and open it in a browser. Crank six times, sell the copper and buy a motor. The file includes the artwork, music and simulation.",
  "",
  "Source commit `" +
    head +
    "`. The evidence archive includes the complete operator ledger, scenario inputs, replay results, balance chart and browser captures.",
  "",
  "## Checks",
  "",
  "- " +
    summary.intervals.toLocaleString("en-US") +
    " intervals matched the independent unit simulation across " +
    summary.seconds.toLocaleString("en-US") +
    " seconds.",
  "- " +
    proof.simulations +
    " paired strategy runs completed. Median times to the Deep Bell were " +
    results.heat.p50 +
    "s for clean, " +
    results.rail.p50 +
    "s for rail and " +
    results.feed.p50 +
    "s for drift.",
  "- " +
    proof.fixtures +
    " exact replay fixtures include 72-hour restores, three charters and 31,536,000 seconds of production.",
  "- Seven altered ledgers failed semantic verification after rehashing.",
  "- Offline game, isolated playtest, save transfers and audio checks passed on " +
    browserList +
    ".",
  "- All 37 browser checkpoints matched the independent model across a 72-hour reload and furnace restart.",
  "- Ore-Hours-Playtest.html runs separately from saved games. Its optional anonymous report stays local.",
  "",
  "## Open gates",
  "",
  "The flagship source and history floors remain open. Blinded human playtesting, physical controller testing and listening review remain unverified. The automated playtest checks the report workflow.",
  "",
  "To reproduce, check out the tag with Node 24.21.0 and run `npm ci`, `npm test`, `npm run acceptance` and `npm run verify`.",
];
writeFileSync(join(output, notes), lines.join("\n") + "\n");
const assets = [html, trial, archive, notes];
for (const f of assets)
  assert.ok(statSync(join(output, f)).size < 32 * 1024 * 1024);
writeFileSync(
  join(output, "SHA256SUMS"),
  assets.map((name) => sha(join(output, name)) + "  " + name).join("\n") + "\n",
);
console.log("Prepared " + tag + " from " + head);
