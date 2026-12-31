import test from "node:test";
import assert from "node:assert/strict";
import { demo, summary, run } from "../tools/ledger.js";
import { play, policies } from "../tools/strategy.js";
import { scenarios, standard } from "../src/challenge.js";
import { replay } from "../tools/replay.js";

test("the operator demo verifies closed feed, offline resume and a clean room restart", () => {
  const trace = demo();
  replay(trace);
  const [closed, reopened] = summary(trace);
  assert.equal(closed.limit, "Closed feed");
  assert.equal(reopened.limit, "Drill + Rail");
  assert.equal(reopened.consumed - closed.consumed, 131);
  assert.equal(reopened.shipped - closed.shipped, 118);
});
test("independent unit replay reconstructs the whole timeline and every earned unlock", () => {
  for (const route of Object.keys(policies))
    for (const config of [standard, ...scenarios]) {
      const { log, s } = play(route, config, { trace: true });
      log.push([s.time, "prestige", "hands"], [0, "advance", 15]);
      replay(run(config, log));
    }
});
test("replay detects changes to time, stock, income, stages and consumed ore", () => {
  const trace = demo();
  for (const k of ["time", "raw", "income", "stage", "melted"]) {
    const changed = structuredClone(trace);
    const row = changed.ledger.at(-1);
    row[k] += k === "income" ? 1n : 1;
    assert.throws(() => replay(changed));
  }
});
