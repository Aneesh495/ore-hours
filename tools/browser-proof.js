import assert from "node:assert/strict";
import { origin, reference, limit } from "./oracle.js";
import { get, manifest } from "./provenance.js";
export const engines = ["chromium", "firefox", "webkit"];
export function browserFiles() {
  return [
    "browser-trace.json",
    ...engines.flatMap((engine) => {
      const prefix = engine === "chromium" ? "" : engine + "-";
      return ["browser.json", "first.png", "mobile.png", "operations.png"].map(
        (name) => prefix + name,
      );
    }),
  ];
}
export function verifyBrowsers() {
  const bundle = get("browser-manifest.json");
  assert.deepEqual(bundle.files, manifest(browserFiles()));
  assert.match(bundle.game, /^[a-f0-9]{64}$/);
  assert.match(bundle.playtest, /^[a-f0-9]{64}$/);
  assert.notEqual(bundle.game, bundle.playtest);
  const reports = [];
  for (const engine of engines) {
    const report = get(
      (engine === "chromium" ? "" : engine + "-") + "browser.json",
    );
    assert.equal(report.engine, engine);
    assert.equal(report.offline, true);
    assert.deepEqual(report.errors, []);
    assert.deepEqual(report.study, {
      session: "automated",
      download: true,
      anonymous: true,
      isolated: true,
    });
    assert.equal(report.checkpoints, engine === "chromium" ? 37 : 0);
    for (const required of [
      "audio playback",
      "D-pad navigation",
      "duplicate import",
      "save lineage",
      "paused forecast",
      "charter",
      "manual dispatch",
      "reload",
      "mobile",
    ])
      assert.ok(report.actions.includes(required));
    for (const [key, length] of [
      ["music", 42],
      ["effect", 1.1],
    ]) {
      const item = report.sound[key];
      assert.equal(item.clipped, 0);
      assert.equal(item.nonFinite, 0);
      assert.ok(item.rms > 0.001 && item.peak > 0.01 && item.peak < 1);
      assert.ok(Math.abs(item.seconds - length) < 0.12);
      assert.ok(item.longestQuietSeconds < 0.8);
    }
    assert.ok(report.sound.music.seam < 0.05);
    reports.push({ engine, version: report.browser });
  }
  return { reports, game: bundle.game, playtest: bundle.playtest };
}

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
