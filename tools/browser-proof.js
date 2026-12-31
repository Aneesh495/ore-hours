import assert from "node:assert/strict";
import { origin, reference, limit } from "./oracle.js";

export function verifyTrace(trace, demo) {
  assert.equal(trace.length, demo.ledger.length);
  const s = origin(demo.config);
  let wall = 1800000000000;
  for (const [i, row] of trace.entries()) {
    const [start, kind, arg] = row.command;
    const target = demo.ledger[i];
    assert.equal(start, s.time);
    assert.equal(kind, target.command[1]);
    if (kind === "offline") {
      assert.deepEqual(arg, [wall, wall + 259200000]);
      wall = arg[1];
      reference(s, "advance", 259200);
    } else {
      assert.deepEqual(row.command, target.command);
      reference(s, kind, arg);
      if (kind === "advance") wall += arg * 1000;
    }
    assert.equal(row.wall, wall);
    assert.equal(row.revision, i + 2);
    assert.equal(row.limit, limit(s));
    assert.equal(row.limit, target.limit);
    assert.deepEqual(row.state, s, "browser state " + i);
    assert.equal(s.income, s.cash + s.spent);
    assert.equal(
      s.mined,
      s.sold +
        s.raw +
        s.sorted +
        s.transit.reduce((a, b) => a + b, 0) +
        s.feed +
        s.melted,
    );
  }
  assert.deepEqual(s, demo.final);
  return trace.length;
}
