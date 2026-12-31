import test from "node:test";
import assert from "node:assert/strict";
import { mine, advance, act } from "../src/mine.js";
import { save, parse, resume, relation, checksum } from "../src/save.js";
import { OFFLINE_LIMIT, encode, decode, dollars } from "../src/rules.js";
import { restore, checkpoint, imported } from "../src/storage.js";
import { scenarios, challenge } from "../src/challenge.js";

function storage() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
  };
}
test("a torn write preserves the committed slot and a corrupt head falls back", () => {
  const store = storage(),
    s = mine();
  const a = checkpoint(store, restore(store), s, 100, "shift");
  act(s, "crank");
  const b = checkpoint(store, a, s, 200);
  const fail = {
    ...store,
    setItem(key, value) {
      if (key.endsWith("head")) throw Error("quota");
      store.setItem(key, value);
    },
  };
  assert.throws(() => checkpoint(fail, b, s, 300), /quota/);
  assert.equal(restore(store).head.hash, b.head.hash);
  store.setItem(b.slot, "{");
  assert.equal(restore(store).recovered, true);
  assert.equal(restore(store).head.revision, 3);
});
test("stale tabs and two copies of one revision cannot replace a checkpoint silently", () => {
  const store = storage(),
    s = mine();
  const a = checkpoint(store, restore(store), s, 100, "mine");
  const b = checkpoint(store, a, s, 200);
  act(s, "crank");
  const fork = save(s, 300, a.head);
  assert.equal(relation(b.head, parse(fork)), "diverged");
  assert.throws(() => imported(b, fork), { code: "CONFLICT" });
  assert.throws(() => checkpoint(store, a, s, 300), { code: "CONFLICT" });
  assert.equal(restore(store).head.hash, b.head.hash);
});
test("import keeps its parent and a new shift gets its own lineage", () => {
  const store = storage();
  const first = checkpoint(store, restore(store), mine(), 5000, "first");
  const second = checkpoint(store, first, mine(), 3000, "second", null);
  assert.equal(second.head.id, "second");
  assert.equal(second.head.wall, 5000);
  assert.equal(second.head.revision, 1);
  const received = checkpoint(
    store,
    second,
    first.head.s,
    6000,
    first.head.id,
    first.head,
  );
  assert.equal(received.head.id, first.head.id);
  assert.equal(received.head.parent, first.head.hash);
  assert.equal(relation(first.head, received.head), "next");
  assert.equal(relation(first.head, parse(encode(first.head))), "duplicate");
  assert.throws(
    () =>
      checkpoint(store, second, first.head.s, 7000, first.head.id, first.head),
    { code: "CONFLICT" },
  );
});
test("offline cap, pauses and rollback respect a monotone wall watermark", () => {
  const s = mine();
  const ret = resume(s, 1000, 999);
  assert.equal(ret.seconds, 0);
  assert.equal(ret.wall, 1000);
  assert.equal(resume(s, 1000, 999999999).seconds, OFFLINE_LIMIT);
  act(s, "pause");
  assert.equal(resume(s, 1000, 2000).seconds, 0);
});
test("schema rejects invalid balances and controls even with a recomputed checksum", () => {
  for (const key of ["raw", "fuel", "speed", "stage", "cash"]) {
    const data = decode(save(mine(), 0));
    delete data.hash;
    data.s[key] = -1;
    assert.throws(
      () => parse(encode({ ...data, hash: checksum(encode(data)) })),
      { code: "SAVE" },
    );
  }
  assert.throws(() => challenge({ ...scenarios[0], fuel: true, cooling: 1 }), {
    code: "MIX",
  });
  assert.throws(() => challenge({ ...scenarios[1], version: 0 }), {
    code: "SCHEMA",
  });
});
test("cents preserve 49-digit exact integers and formatting never uses a floating approximation", () => {
  const v = 10n ** 48n + 9999n;
  assert.equal(decode(encode(v)), v);
  assert.equal(dollars(v), "$1.00e46");
  assert.equal(dollars(12345n), "$123.45");
});
