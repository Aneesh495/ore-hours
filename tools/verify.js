import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { verifyTrace, verifyBrowsers } from "./browser-proof.js";
import { join } from "node:path";
import { get, root, source, manifest, digest, put } from "./provenance.js";
import { encode } from "../src/rules.js";
import { balance } from "./balance.js";
import { differential } from "./differential.js";
import { fixtures, recovery } from "./campaign.js";
import { replay } from "./replay.js";
import { chart } from "./chart.js";

function verifyLedger(record) {
  const s = replay(record);
  assert.equal(
    s.mined,
    s.raw +
      s.sorted +
      s.transit.reduce((a, b) => a + b, 0) +
      s.sold +
      s.feed +
      s.melted,
  );
  assert.equal(s.income, s.spent + s.cash);
}
function controls(record) {
  const changes = {
    clock: (r) => r.ledger.at(-1).time++,
    inventory: (r) => r.ledger.at(-1).raw++,
    income: (r) => (r.ledger.at(-1).income += 100n),
    stage: (r) => r.ledger.at(-1).stage++,
    consumption: (r) => r.ledger.at(-1).melted++,
    delivered: (r) => r.ledger.at(-1).shipped++,
    prestige: (r) => r.final.prestige++,
  };
  const rejections = [];
  for (const [field, mutate] of Object.entries(changes)) {
    const attacked = structuredClone(record);
    mutate(attacked);
    const bytes = encode(attacked);
    const hash = digest(bytes);
    assert.notEqual(hash, digest(encode(record)));
    assert.equal(digest(bytes), hash);
    let reason;
    try {
      verifyLedger(attacked);
    } catch (error) {
      if (error.code !== "ERR_ASSERTION") throw error;
      reason = error.message.split("\n")[0];
    }
    assert.ok(reason, "Failed to detect " + field);
    rejections.push({ field, hash, reason });
  }
  return rejections;
}
function verify() {
  const files = [
    "run.json",
    "source.json",
    "intervals.json",
    "balance.json",
    "fixtures.json",
    "balance.svg",
    "recovery.json",
  ];
  assert.deepEqual(get("manifest.json"), manifest(files));
  const inputs = source();
  assert.deepEqual(get("source.json"), inputs);
  const report = get("run.json");
  assert.equal(report.version, 1);
  assert.equal(report.sha, inputs.revision);
  assert.equal(report.node, "v24.21.0");
  assert.ok(report.peakKiB > 0 && report.elapsedMs > 0);
  const intervals = get("intervals.json");
  assert.equal(intervals.total.intervals, 100000);
  assert.equal(intervals.cases.length, 200);
  assert.deepEqual(intervals, differential());
  const lab = get("balance.json");
  assert.equal(lab.rows.length, 2304);
  assert.deepEqual(lab, balance());
  assert.equal(readFileSync(join(root, "balance.svg"), "utf8"), chart(lab));
  const records = get("fixtures.json");
  assert.deepEqual(records, fixtures());
  const rows = Object.values(records);
  const browsers = existsSync(join(root, "browser-manifest.json"))
    ? verifyBrowsers()
    : null;
  const browserCheckpoints = existsSync(join(root, "browser-trace.json"))
    ? verifyTrace(get("browser-trace.json"), records.demo)
    : 0;
  for (const record of rows) verifyLedger(record);
  assert.deepEqual(get("recovery.json"), recovery());
  const rejections = controls(records.demo);
  const verification = {
    version: 1,
    sha: inputs.revision,
    sourceFiles: Object.keys(inputs.files).length,
    intervalCount: intervals.total.intervals,
    simulations: lab.rows.length,
    fixtures: rows.length,
    browserCheckpoints,
    browsers,
    yearSeconds: records.year.final.time,
    negativeControls: rejections,
  };
  put("verification.json", verification);
  console.log(encode(verification));
}
verify();
