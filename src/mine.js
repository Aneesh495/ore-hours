import {
  VERSION,
  YEAR,
  keys,
  equipment,
  price,
  integer,
  requireRule,
} from "./rules.js";
export function mine() {
  return {
    version: VERSION,
    time: 0,
    stage: 0,
    cash: 0n,
    income: 0n,
    spent: 0n,
    level: Object.fromEntries(keys.map((k) => [k, 0])),
    raw: 0,
    sorted: 0,
    transit: [0, 0, 0],
    feed: 0,
    stock: 0,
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
    auto: true,
    open: true,
    speed: 1,
    paused: false,
    last: [0, 0, 0, 0, 0],
  };
}
export function capacity(s) {
  return {
    bin: 20 + 20 * s.level.shed,
    drill: s.level.drill,
    sorter: 2 + 2 * s.level.sorter,
    rail: 2 + 2 * s.level.rail,
    kiln: 1 + s.level.kiln,
    power: 4 + 3 * s.level.grid,
    cooling: 3 + 2 * s.level.fan,
  };
}
function pay(s, amount) {
  requireRule(s.cash >= amount, "FUNDS", "Sell ore or ship ingots first.");
  s.cash -= amount;
  s.spent += amount;
}
function earn(s, amount) {
  s.cash += amount;
  s.income += amount;
}
export function act(s, kind, arg) {
  const c = capacity(s);
  switch (kind) {
    case "crank":
      requireRule(
        s.raw < c.bin,
        "FULL",
        "Ore bin full. Sell ore or let the screen run.",
      );
      s.raw++;
      s.mined++;
      break;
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
      s.open = !s.open;
      break;
    case "ship":
      s.auto = !s.auto;
      break;
    case "pause":
      s.paused = !s.paused;
      break;
    case "speed":
      requireRule([1, 2, 4].includes(arg), "SPEED", "Choose 1, 2 or 4.");
      s.speed = arg;
      break;
    default:
      requireRule(false, "ACTION", "Unknown action.");
  }
}
function tick(s, c) {
  const room = c.bin - s.raw;
  const drill = Math.min(c.drill, room, c.power);
  s.raw += drill;
  s.mined += drill;
  const screen = Math.min(s.raw, c.sorter, c.bin - s.sorted);
  s.raw -= screen;
  s.sorted += screen;
  s.screened += screen;
  const delivered = Math.min(s.transit[0], c.bin - s.feed);
  s.feed += delivered;
  s.transit[0] -= delivered;
  if (!s.transit[0]) {
    s.transit.shift();
    const hauled = Math.min(s.sorted, c.rail);
    s.transit.push(hauled);
    s.sorted -= hauled;
    s.hauled += hauled;
  }
  const melt = s.open
    ? Math.min(s.feed, c.kiln, c.power - drill, c.bin - s.stock)
    : 0;
  s.feed -= melt;
  s.melted += melt;
  s.stock += melt;
  s.bars += melt;
  const ship = s.auto ? s.stock : 0;
  s.stock -= ship;
  s.shipped += ship;
  earn(s, BigInt(ship) * 500n);
  s.last = [drill, screen, s.transit[2], melt, ship];
  s.time++;
}
export function advance(s, seconds) {
  requireRule(
    integer(seconds, 0, YEAR - s.time),
    "TIME",
    "Time outside the one-year run limit.",
  );
  if (s.paused) return;
  const c = capacity(s);
  for (let i = 0; i < seconds; i++) tick(s, c);
}
export function audit(s) {
  const total =
    s.raw +
    s.sorted +
    s.transit.reduce((a, b) => a + b, 0) +
    s.feed +
    s.melted +
    s.sold;
  requireRule(
    s.mined === total &&
      s.melted === s.bars + s.waste &&
      s.bars === s.shipped + s.stock,
    "ORE",
    "Unbalanced ore.",
  );
  requireRule(s.income === s.cash + s.spent, "CASH", "Unbalanced cash.");
}
