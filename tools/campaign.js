import assert from "node:assert/strict";
import { act, mine, advance, audit } from "../src/mine.js";
import { standard, scenarios } from "../src/challenge.js";
import { save, parse, resume } from "../src/save.js";
import { checkpoint, restore } from "../src/storage.js";
import { YEAR, OFFLINE_LIMIT } from "../src/rules.js";
import { play, policies } from "./strategy.js";
import { demo, run } from "./ledger.js";

export const variants = [standard, ...scenarios];
export function fixtures() {
  const records = { demo: demo() };
  for (const key of Object.keys(policies)) {
    for (const [i, config] of variants.entries()) {
      const { s, log } = play(key, config, { trace: true });
      assert.ok(s.finished && s.result > 0);
      log.push(
        [
          s.time,
          "prestige",
          { heat: "steam", rail: "credit", feed: "hands" }[key],
        ],
        [0, "advance", 60],
      );
      records[key + "-" + i] = run(config, log);
    }
  }
  for (const [i, config] of variants.entries()) {
    const { s, log } = play("heat", config, { trace: true, horizon: 100 });
    const wall = 1800000000000;
    log.push([s.time, "offline", [wall, wall + OFFLINE_LIMIT * 1000]]);
    const record = run(config, log);
    assert.equal(record.final.time - s.time, OFFLINE_LIMIT);
    records["offline-" + i] = record;
  }
  const { s, log } = play("heat", standard, { trace: true });
  log.push([s.time, "advance", YEAR - s.time]);
  records.year = run(standard, log);
  assert.equal(records.year.final.time, YEAR);
  assert.ok(records.year.skips > 1000000);
  const first = play("heat", standard, { trace: true, horizon: 70 });
  const end = first.s.time;
  records.clock = run(standard, [
    ...first.log,
    [end, "offline", [5000, 1]],
    [end, "offline", [5000, 9999999999]],
  ]);
  assert.equal(records.clock.final.time, end + OFFLINE_LIMIT);
  const extra = play("rail", standard, { trace: true });
  const t = extra.s.time;
  extra.log.push(
    [t, "broker", null],
    [t, "study", "routes"],
    [t, "trip", "spring"],
    [t, "order", "glass"],
    [t, "feed", null],
    [t, "advance", 220],
    [t + 220, "feed", null],
    [t + 220, "layout", "drift"],
    [t + 220, "advance", 55],
    [t + 275, "repair", null],
    [t + 275, "diesel", null],
    [t + 275, "fuel", null],
    [t + 275, "advance", 100],
  );
  records.creative = run(standard, extra.log);
  return records;
}
export function recovery() {
  const s = mine();
  const data = new Map();
  const store = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  };
  const current = checkpoint(store, restore(store), s, 5000, "campaign");
  act(s, "crank");
  const broken = {
    ...store,
    setItem(key, value) {
      if (key.endsWith("head")) throw Error("interruption");
      store.setItem(key, value);
    },
  };
  assert.throws(() => checkpoint(broken, current, s, 6000), /interruption/);
  assert.equal(restore(store).head.hash, current.head.hash);
  const branch = checkpoint(store, current, s, 6000);
  assert.throws(() => checkpoint(store, current, s, 7000), {
    code: "CONFLICT",
  });
  const copy = parse(save(s, 7000, branch.head));
  const report = resume(copy.s, copy.wall, 1000);
  assert.equal(report.seconds, 0);
  assert.equal(report.wall, 7000);
  assert.equal(report.rollback, true);
  audit(copy.s);
  const outage = play("heat", standard, { horizon: 1770 }).s;
  advance(outage, 1770 - outage.time);
  const before = outage.mined;
  advance(outage, 30);
  assert.equal(outage.mined, before);
  assert.deepEqual(outage.last.slice(0, 4), [0, 0, 0, 0]);
  audit(outage);
  return {
    interruptedWrite: true,
    staleWriter: true,
    rollback: report,
    rockfallSeconds: 30,
    rockfallMined: outage.mined - before,
  };
}
