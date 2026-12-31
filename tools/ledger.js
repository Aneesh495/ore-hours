import { mine, act, advance, audit } from "../src/mine.js";
import { bottleneck } from "../src/forecast.js";
import { OFFLINE_LIMIT } from "../src/rules.js";
import { save, parse, resume } from "../src/save.js";
import { standard } from "../src/challenge.js";
import { play } from "./strategy.js";

function row(s, command) {
  return {
    command,
    time: s.time,
    income: s.income,
    spent: s.spent,
    cash: s.cash,
    mined: s.mined,
    sold: s.sold,
    raw: s.raw,
    sorted: s.sorted,
    cars: s.transit.slice(),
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
    limit: bottleneck(s),
  };
}
export function run(config, commands) {
  let s = mine(config);
  const ledger = [];
  let skips = 0;
  for (const command of commands) {
    const [time, kind, arg] = command;
    if (s.time !== time) throw Error("Command clock mismatch.");
    if (kind === "advance") skips += advance(s, arg).skipped;
    else if (kind === "offline") {
      const [wall, now] = arg;
      const copy = parse(save(s, wall));
      s = copy.s;
      resume(s, copy.wall, now);
    } else act(s, kind, arg ?? undefined);
    audit(s);
    ledger.push(row(s, command));
  }
  return { version: 1, config, ledger, final: s, skips };
}
export function demo() {
  const log = play("rail", standard, { horizon: 100, trace: true }).log;
  const time = log.at(-1)[0] + log.at(-1)[2];
  const end = time + OFFLINE_LIMIT;
  log.push(
    [time, "feed", null],
    [time, "offline", [1000, 1000 + OFFLINE_LIMIT * 1000]],
    [end, "layout", "clean"],
    [end, "feed", null],
    [end, "advance", 60],
  );
  return run(standard, log);
}
export function summary(record) {
  return record.ledger
    .filter((r) => r.command[1] === "offline" || r === record.ledger.at(-1))
    .map((r) => ({
      time: r.time,
      limit: r.limit,
      ore: r.mined,
      sold: r.sold,
      remaining: r.raw + r.sorted + r.feed + r.cars.reduce((a, b) => a + b, 0),
      consumed: r.melted,
      shipped: r.shipped,
      slag: r.waste,
      cash: r.cash,
    }));
}
