import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { act, advance, audit, mine } from "../src/mine.js";
import { encode, price } from "../src/rules.js";
import { scenarios, standard } from "../src/challenge.js";
import { origin, reference } from "./oracle.js";

const variants = [standard, ...scenarios];
const products = ["drill", "kiln", "grid", "fan", "sorter", "rail", "shed"];
export function compare(seed, intervals = 500) {
  const config = variants[seed % variants.length];
  const state = mine(config);
  const expected = origin(config);
  const hash = createHash("sha256");
  let random = seed + 1;
  const next = (n) => {
    random = (Math.imul(1664525, random) + 1013904223) >>> 0;
    return random % n;
  };
  const counts = {
    intervals: 0,
    seconds: 0,
    skipped: 0,
    blocked: 0,
    starved: 0,
    upgrades: 0,
    occupied: 0,
    hot: 0,
  };
  function action(kind, arg) {
    act(state, kind, arg);
    reference(expected, kind, arg);
    if (kind === "buy" && state.transit.some(Boolean)) counts.upgrades++;
  }
  for (let i = 0; i < 6; i++) action("crank");
  action("sell");
  action("buy", "drill");
  for (let i = 0; i < intervals; i++) {
    if (i % 50 === 0 && !state.config.sealed) action("feed");
    if (i % 79 === 0) action("ship");
    if (i % 100 === 75 && state.diesel && !state.fuel && state.cash >= 6000n)
      action("fuel");
    if (i % 150 === 41 && state.stage >= 1 && state.cash >= 4000n) {
      const choice = ["loop", "clean", "drift"][next(3)];
      if (choice !== state.layout) action("layout", choice);
    }
    if (state.stock && !state.auto && next(5) === 0) action("dispatch");
    if (state.raw && next(17) === 0) action("sell");
    const choice = products[next(products.length)];
    if (
      state.level[choice] < 5 &&
      state.cash >= price(state, choice) &&
      next(3) === 0
    )
      action("buy", choice);
    const duration = 1 + next(32);
    counts.skipped += advance(state, duration).skipped;
    reference(expected, "advance", duration);
    audit(state);
    const actual = encode(state);
    if (actual !== encode(expected))
      assert.deepEqual(state, expected, "seed " + seed + " interval " + i);
    hash.update(actual);
    counts.intervals++;
    counts.seconds += duration;
    if (
      state.transit[0] &&
      state.feed === state.config.bins + 20 * state.level.shed
    )
      counts.blocked++;
    if (state.diesel && !state.fuel) counts.starved++;
    if (state.raw || state.sorted || state.feed || state.stock)
      counts.occupied++;
    if (state.overheat) counts.hot++;
  }
  return { seed, config: config.name, counts, digest: hash.digest("hex") };
}
export function differential() {
  const cases = Array.from({ length: 200 }, (_, i) => compare(i));
  const total = {};
  for (const { counts } of cases)
    for (const [key, value] of Object.entries(counts))
      total[key] = (total[key] || 0) + value;
  for (const n of Object.values(total)) assert.ok(n > 0);
  return { intervalsPerCase: 500, cases, total };
}
