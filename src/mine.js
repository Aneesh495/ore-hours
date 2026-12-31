import {
  VERSION,
  YEAR,
  keys,
  equipment,
  price,
  integer,
  requireRule,
} from "./rules.js";
import { span, cycle, idle } from "./clock.js";
import { standard, challenge } from "./challenge.js";
import {
  programs,
  work,
  pay,
  earn,
  market,
  milestones,
  rewards,
  ship,
  jobs,
} from "./operations.js";

export function mine(
  config = standard,
  program = null,
  badges = [],
  prestige = 0,
) {
  const rules = challenge(config);
  const start = program === "credit" ? 25000n : 0n;
  return {
    version: VERSION,
    config: rules,
    time: 0,
    stage: 0,
    cash: start,
    income: start,
    spent: 0n,
    level: Object.fromEntries(
      keys.map((k) => [k, k === "drill" && program === "hands" ? 1 : 0]),
    ),
    raw: 0,
    sorted: 0,
    transit: Array(rules.delay).fill(0),
    feed: 0,
    stock: 0,
    spot: 0,
    heat: 0,
    wear: 0,
    mined: 0,
    screened: 0,
    hauled: 0,
    melted: 0,
    sold: 0,
    bars: 0,
    shipped: 0,
    waste: 0,
    rich: 0,
    dust: 0,
    grade: 0,
    service: 0,
    overheat: 0,
    fuel: rules.fuel ? 120 : 0,
    diesel: rules.fuel,
    refill: false,
    auto: true,
    open: true,
    speed: 1,
    paused: false,
    broker: false,
    last: [0, 0, 0, 0, 0],
    layout: "bench",
    crew: "solo",
    order: null,
    contracts: 0,
    expired: 0,
    expedition: null,
    returns: 0,
    research: [],
    discoveries: [],
    history: [],
    finished: null,
    result: null,
    prestige,
    program,
    badges,
  };
}
export function capacity(s) {
  const { config: r, level: l, layout, crew, discoveries: d, program } = s;
  const robots = crew === "robots";
  const boost = program === "steam" ? 2 : 0;
  const cut = layout === "drift" ? 2 : layout === "clean" ? -1 : 0;
  return {
    bin: r.bins + 20 * l.shed,
    drill: l.drill
      ? Math.max(1, l.drill + cut + (robots ? 3 : crew === "miners" ? 1 : 0))
      : 0,
    sorter: 2 + 2 * l.sorter + (crew === "miners" ? 2 : 0),
    rail: 2 + 2 * l.rail + (layout === "loop" ? 3 : 0),
    delay: r.delay + (layout === "loop" ? 2 : 0),
    kiln: 1 + l.kiln + (layout === "clean" ? 2 : 0),
    power:
      r.power +
      3 * l.grid +
      boost +
      (d.includes("vent") ? 3 : 0) +
      (s.diesel ? 4 : 0),
    cooling:
      r.cooling +
      2 * l.fan +
      boost +
      (d.includes("spring") ? 2 : 0) +
      (layout === "loop" ? 1 : 0),
    slag: layout === "clean" ? 10 : 5,
    grade: d.includes("ridge") ? 3 : 4,
    heat: s.research.includes("ceramics") ? 1 : 2,
    wear: r.brittle ? 2 : 1,
  };
}
export function act(s, kind, arg) {
  const c = capacity(s);
  const needsArg = [
    "buy",
    "layout",
    "order",
    "study",
    "crew",
    "trip",
    "speed",
    "prestige",
  ].includes(kind);
  requireRule(
    needsArg
      ? typeof arg === "string" || kind === "speed"
      : arg === undefined || arg === null,
    "ARGUMENT",
    "Invalid action argument.",
  );
  switch (kind) {
    case "crank": {
      requireRule(
        s.raw < c.bin,
        "FULL",
        "Ore bin full. Sell ore or let the screen run.",
      );
      const n = Math.min(c.bin - s.raw, s.program === "hands" ? 2 : 1);
      s.raw += n;
      s.mined += n;
      break;
    }
    case "sell":
      requireRule(s.raw > 0, "EMPTY", "Crank the drill for ore.");
      earn(s, BigInt(s.raw) * 200n);
      s.sold += s.raw;
      s.raw = 0;
      break;
    case "buy":
      requireRule(
        keys.includes(arg) && s.level[arg] < equipment[arg].max,
        "UPGRADE",
        "Upgrade unavailable.",
      );
      pay(s, price(s, arg));
      s.level[arg]++;
      break;
    case "feed":
      requireRule(!s.config.sealed, "SEALED", "The feed is locked open.");
      s.open = !s.open;
      break;
    case "ship":
      s.auto = !s.auto;
      break;
    case "dispatch":
      requireRule(s.stock > 0, "EMPTY", "No ingots ready.");
      earn(s, BigInt(market(s).price) * BigInt(s.stock));
      s.spot += s.stock;
      s.shipped += s.stock;
      s.stock = 0;
      break;
    case "pause":
      s.paused = !s.paused;
      break;
    case "speed":
      requireRule([1, 2, 4].includes(arg), "SPEED", "Choose 1, 2 or 4.");
      s.speed = arg;
      break;
    case "prestige":
      requireRule(
        s.finished !== null && Object.hasOwn(programs, arg) && s.prestige < 100,
        "PRESTIGE",
        "Ring the Deep Bell first.",
      );
      Object.assign(
        s,
        mine(
          s.config,
          arg,
          [...new Set([...s.badges, ...rewards(s)])],
          s.prestige + 1,
        ),
      );
      break;
    default:
      work(s, kind, arg);
  }
  milestones(s);
  s.history.push([s.time, kind, arg ?? null]);
  if (s.history.length > 512) s.history.splice(0, s.history.length - 512);
}

function transport(s, c) {
  const delivered = Math.min(s.transit[0], c.bin - s.feed);
  s.feed += delivered;
  s.transit[0] -= delivered;
  if (s.transit[0] || s.transit.length > c.delay) {
    if (!s.transit[0]) s.transit.shift();
    return 0;
  }
  s.transit.shift();
  while (s.transit.length < c.delay - 1) s.transit.push(0);
  const hauled = Math.min(s.sorted, c.rail);
  s.transit.push(hauled);
  s.sorted -= hauled;
  s.hauled += hauled;
  return hauled;
}
function smelt(s, c, count) {
  s.feed -= count;
  s.melted += count;
  const slag = Math.floor((s.dust + count) / c.slag);
  s.dust = (s.dust + count) % c.slag;
  const bars = count - slag;
  s.waste += slag;
  s.bars += bars;
  s.stock += bars;
  const rich = Math.floor((s.grade + bars) / c.grade);
  s.grade = (s.grade + bars) % c.grade;
  s.rich += rich;
  if (rich)
    earn(s, BigInt(rich) * (s.research.includes("assay") ? 400n : 200n));
}

function tick(s, c, weather) {
  s.time++;
  const stalled = weather.outage || s.service > 0 || s.overheat > 0;
  if (s.service) s.service--;
  if (s.overheat) s.overheat--;
  if (!stalled && s.diesel && s.refill && !s.fuel && s.cash >= 6000n) {
    pay(s, 6000n);
    s.fuel = 600;
  }
  const powered = s.level.drill > 0 && !stalled && (!s.diesel || s.fuel > 0);
  if (powered && s.diesel) s.fuel--;
  let drill = 0,
    screen = 0,
    haul = 0,
    melt = 0;
  if (powered) {
    const toll = s.layout === "drift" ? 20 : 0;
    const funded = toll ? Number(s.cash / 20n) : c.drill;
    // Reserve a unit of power for a loaded kiln before allocating the rest to the motor.
    const reserve =
      s.open && (s.feed || s.transit[0]) && s.stock < c.bin ? 1 : 0;
    drill = Math.min(c.drill, c.bin - s.raw, c.power - reserve, funded);
    if (toll) pay(s, BigInt(drill * toll));
    s.raw += drill;
    s.mined += drill;
    screen = Math.min(s.raw, c.sorter, c.bin - s.sorted);
    s.raw -= screen;
    s.sorted += screen;
    s.screened += screen;
    haul = transport(s, c);
    const outputRoom = c.bin - s.stock;
    melt = s.open ? Math.min(s.feed, c.kiln, c.power - drill, outputRoom) : 0;
    smelt(s, c, melt);
    s.wear += c.wear * (drill + melt);
    if (s.wear >= 360) {
      s.service = 8;
      s.wear = 0;
    }
  }
  const heat = drill * (s.layout === "drift" ? 2 : 1) + melt * c.heat;
  s.heat = Math.max(0, s.heat + heat - c.cooling + weather.heat);
  if (s.heat >= 100) {
    s.overheat = 12;
    s.heat = 80;
  }
  const shipped = ship(s, weather.price);
  if (s.time % 120 === 0) s.spot = 0;
  s.last = [drill, screen, haul, melt, shipped];
  milestones(s);
}

export function audit(s) {
  const aboard = s.transit.reduce((a, b) => a + b, 0);
  const c = capacity(s);
  requireRule(
    [s.raw, s.sorted, s.stock, s.feed].every((n) => integer(n, 0, c.bin)) &&
      s.transit.every((n) => integer(n, 0, 32)) &&
      s.transit.length >= 1 &&
      s.transit.length <= 12,
    "BIN",
    "Invalid inventory.",
  );
  requireRule(
    s.mined === s.raw + s.screened + s.sold &&
      s.screened === s.sorted + s.hauled &&
      s.hauled === aboard + s.feed + s.melted &&
      s.melted === s.bars + s.waste &&
      s.bars === s.shipped + s.stock,
    "ORE",
    "Unbalanced ore.",
  );
  requireRule(
    s.income === s.cash + s.spent && s.cash >= 0n,
    "CASH",
    "Unbalanced cash.",
  );
}
export function advance(s, seconds) {
  requireRule(
    integer(seconds, 0, YEAR - s.time),
    "TIME",
    "Time outside the one-year run limit.",
  );
  const stats = { ticks: 0, skipped: 0 };
  if (s.paused) return stats;
  const seen = new Map();
  let c = capacity(s);
  const end = s.time + seconds;
  while (s.time < end) {
    const left = end - s.time;
    const skipped =
      left > 1 &&
      (idle(s, left) ||
        (left >= 7200 && s.time % 120 === 0 && cycle(s, left, seen)));
    if (skipped) {
      stats.skipped += skipped;
      continue;
    }
    const previous =
      left > 2
        ? { raw: s.raw, sorted: s.sorted, feed: s.feed, stock: s.stock }
        : null;
    if (s.order || s.expedition) {
      jobs(s);
      c = capacity(s);
    }
    tick(s, c, market(s));
    stats.ticks++;
    if (previous) stats.skipped += span(s, c, previous, end - s.time);
  }
  if (s.history.length > 512) s.history.splice(0, s.history.length - 512);
  return stats;
}
