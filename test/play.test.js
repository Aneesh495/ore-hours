import test from "node:test";
import assert from "node:assert/strict";
import { play, policies } from "../tools/strategy.js";
import { scenarios, standard } from "../src/challenge.js";
import { act, advance, audit, mine } from "../src/mine.js";
import { upgrades, projection, bottleneck } from "../src/forecast.js";

test("each route completes six distinct stages, expeditions and charter resets", () => {
  for (const key of Object.keys(policies)) {
    for (const config of [standard, ...scenarios]) {
      const { s } = play(key, config);
      assert.equal(s.stage, 5);
      assert.ok(s.finished);
      assert.ok(s.result > 0);
      assert.deepEqual(
        s.history.filter((row) => row[1] === "stage").map((row) => row[2]),
        [1, 2, 3, 4, 5],
      );
      for (const charter of ["credit", "steam", "hands"]) {
        const copy = structuredClone(s);
        act(copy, "prestige", charter);
        assert.equal(copy.stage, 0);
        assert.ok(copy.badges.includes("Deep Bell"));
        assert.equal(copy.program, charter);
        audit(copy);
      }
    }
  }
});
test("forecasts leave the mine intact and reproduce the forecast income", () => {
  const s = mine();
  for (let i = 0; i < 20; i++) act(s, "crank");
  act(s, "sell");
  act(s, "buy", "drill");
  advance(s, 120);
  const initial = structuredClone(s);
  const plan = upgrades(s);
  assert.deepEqual(s, initial);
  assert.ok(plan.options.length);
  const option = plan.options[0];
  act(s, "pause");
  assert.deepEqual(upgrades(s), plan);
  assert.equal(s.paused, true);
  assert.equal(s.time, initial.time);
  act(s, "pause");
  act(s, "buy", option.key);
  const after = projection(s);
  assert.equal(after.net + option.cost, plan.base.net + option.gain);
  assert.equal(after.net - option.cost - plan.base.net, option.netChange);
  act(s, "feed");
  assert.equal(bottleneck(s), "Closed feed");
  assert.equal(projection(s).bars, 0);
});
test("blocked trains retain cargo and changing layouts does not lose it", () => {
  const { s } = play("rail");
  act(s, "feed");
  advance(s, 500);
  const full = s.mined;
  advance(s, 100);
  assert.equal(s.mined, full);
  act(s, "layout", "clean");
  act(s, "feed");
  advance(s, 500);
  assert.ok(s.mined > full);
  audit(s);
});
