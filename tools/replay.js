import assert from "node:assert/strict";
import { origin, reference, limit } from "./oracle.js";
export function replay(record) {
  assert.equal(record.version, 1);
  const s = origin(record.config);
  assert.ok(record.ledger.length > 0 && record.ledger.length <= 10000);
  for (const observed of record.ledger) {
    const [time, kind, arg] = observed.command;
    assert.equal(time, s.time, "command clock");
    if (kind === "offline") {
      const [wall, now] = arg;
      assert.ok([wall, now].every((x) => Number.isSafeInteger(x) && x >= 0));
      const seconds = Math.max(
        0,
        Math.min(259200, Math.trunc((now - wall) / 1000), 31536000 - s.time),
      );
      reference(s, "advance", seconds);
    } else reference(s, kind, arg);
    const expected = {
      command: observed.command,
      time: s.time,
      income: s.income,
      spent: s.spent,
      cash: s.cash,
      mined: s.mined,
      sold: s.sold,
      raw: s.raw,
      sorted: s.sorted,
      cars: s.transit,
      feed: s.feed,
      melted: s.melted,
      waste: s.waste,
      bars: s.bars,
      stock: s.stock,
      shipped: s.shipped,
      rich: s.rich,
      stage: s.stage,
      contracts: s.contracts,
      returns: s.returns,
      limit: limit(s),
    };
    assert.deepEqual(observed, expected, "timeline " + time + " " + kind);
    assert.equal(
      s.mined,
      s.raw +
        s.sorted +
        s.sold +
        s.feed +
        s.melted +
        s.transit.reduce((x, y) => x + y, 0),
    );
    assert.equal(s.bars + s.waste, s.melted);
    assert.equal(s.shipped + s.stock, s.bars);
    assert.equal(s.cash + s.spent, s.income);
  }
  assert.deepEqual(record.final, s, "final state");
  return s;
}
