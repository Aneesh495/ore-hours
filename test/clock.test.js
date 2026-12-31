import test from "node:test";
import assert from "node:assert/strict";
import { act, advance, audit, mine } from "../src/mine.js";
import { YEAR } from "../src/rules.js";
import { scenarios } from "../src/challenge.js";

test("bulk operations preserve grade, shifts, price boundaries and maintenance", () => {
  const s = mine();
  s.stage = 5;
  s.finished = 0;
  s.result = 0;
  s.level.drill = 1;
  const slow = structuredClone(s);
  const times = advance(s, 200000);
  for (let i = 0; i < 200000; i++) advance(slow, 1);
  assert.deepEqual(s, slow);
  assert.ok(times.skipped > 100000);
  audit(s);
});
test("year limit and fast forward of full or empty mines", () => {
  const s = mine();
  assert.equal(advance(s, YEAR).skipped, YEAR);
  assert.throws(() => advance(s, 1), { code: "TIME" });
  const blocked = mine();
  blocked.level.drill = 1;
  act(blocked, "feed");
  assert.ok(advance(blocked, 86400).skipped > 80000);
  audit(blocked);
  assert.equal(blocked.melted, 0);
});
test("diesel cannot run on an empty tank", () => {
  const s = mine(scenarios[1]);
  s.level.drill = 1;
  advance(s, 500);
  assert.equal(s.fuel, 0);
  const quantity = s.mined;
  act(s, "fuel");
  advance(s, 5);
  assert.ok(s.mined > quantity);
  audit(s);
});
