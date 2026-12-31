import test from "node:test";
import assert from "node:assert/strict";
import { compare } from "../tools/differential.js";
test("reserve stock space before slag separation, even with a blocked car", () => {
  const run = compare(0, 170);
  assert.equal(run.counts.intervals, 170);
  assert.ok(run.counts.blocked > 0);
});
test("fuel exhaustion and upgrades retain all material in transit", () => {
  const run = compare(2, 300);
  assert.ok(run.counts.starved > 0);
  assert.ok(run.counts.upgrades > 0);
});
