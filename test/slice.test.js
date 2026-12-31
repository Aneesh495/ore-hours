import test from "node:test";
import assert from "node:assert/strict";
import { mine, act, advance, audit } from "../src/mine.js";
import { read, save } from "../src/save.js";
test("six turns buy a motor and restore a working pipeline", () => {
  const s = mine();
  for (let i = 0; i < 6; i++) act(s, "crank");
  act(s, "sell");
  act(s, "buy", "drill");
  advance(s, 2);
  const copy = read(save(s, 1000), 11000);
  assert.equal(copy.time, 12);
  assert.equal(copy.shipped, 8);
  audit(copy);
});
