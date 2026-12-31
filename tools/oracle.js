// Independent unit-flow reference. No production modules or accelerated clock.
const costs = {
  drill: 1200,
  sorter: 2500,
  rail: 3200,
  kiln: 4000,
  shed: 1800,
  fan: 4500,
  grid: 5500,
};
const contracts = {
  smith: [24, 800, 90],
  bridge: [96, 1000, 180],
  glass: [180, 1300, 200],
};
const exploration = {
  spring: [12000, 90],
  ridge: [18000, 120],
  vent: [20000, 150],
};
const research = {
  assay: 50000,
  ceramics: 70000,
  robotics: 85000,
  routes: 60000,
};
const stages = [30, 60, 3, 2, 1500, 5000];

function check(ok, reason) {
  if (!ok) throw Error("Reference " + reason);
}
function change(s, cents) {
  if (cents < 0) s.spent -= BigInt(cents);
  else s.income += BigInt(cents);
  s.cash += BigInt(cents);
  check(s.cash >= 0, "budget");
}
export function origin(config) {
  return {
    version: 1,
    config,
    time: 0,
    stage: 0,
    cash: 0n,
    income: 0n,
    spent: 0n,
    level: { drill: 0, sorter: 0, rail: 0, kiln: 0, shed: 0, fan: 0, grid: 0 },
    raw: 0,
    sorted: 0,
    transit: Array(config.delay).fill(0),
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
    fuel: config.fuel ? 120 : 0,
    diesel: config.fuel,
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
    prestige: 0,
    program: null,
    badges: [],
  };
}
function unlock(s) {
  const counts = [
    s.sold + s.shipped,
    s.shipped,
    s.contracts,
    s.discoveries.length,
    s.shipped,
    s.shipped,
  ];
  while (s.stage < 5 && counts[s.stage] >= stages[s.stage]) {
    s.history.push([s.time, "stage", ++s.stage]);
  }
  if (s.stage === 5 && s.shipped >= 5000 && s.finished === null) {
    s.finished = s.time;
    s.history.push([s.time, "deep", 5]);
  }
  if (s.result === null) {
    if (s.shipped >= s.config.target) s.result = s.time;
    else if (s.config.deadline > 0 && s.time >= s.config.deadline)
      s.result = -1;
  }
}
function quote(s) {
  return (
    [500, 430, 620, 550][Math.trunc(s.time / 120) % 4] +
    (s.program === "credit" ? 50 : 0) -
    (s.spot >= 180 ? 80 : 0)
  );
}
function capacity(s) {
  const r = s.config,
    l = s.level;
  const crew = s.crew === "miners" ? 1 : s.crew === "robots" ? 3 : 0;
  const dig =
    l.drill + crew + (s.layout === "drift" ? 2 : s.layout === "clean" ? -1 : 0);
  const steam = s.program === "steam" ? 2 : 0;
  return {
    take: l.drill === 0 ? 0 : Math.max(1, dig),
    max: r.bins + 20 * l.shed,
    sort: 2 * (1 + l.sorter + (s.crew === "miners" ? 1 : 0)),
    ship: 2 * (1 + l.rail) + (s.layout === "loop" ? 3 : 0),
    delay: r.delay + (s.layout === "loop" ? 2 : 0),
    melt: 1 + l.kiln + (s.layout === "clean" ? 2 : 0),
    cooling:
      r.cooling +
      2 * l.fan +
      steam +
      (s.discoveries.includes("spring") ? 2 : 0) +
      (s.layout === "loop" ? 1 : 0),
    watts:
      r.power +
      3 * l.grid +
      steam +
      (s.discoveries.includes("vent") ? 3 : 0) +
      (s.diesel ? 4 : 0),
  };
}
export function limit(s) {
  const c = capacity(s);
  if (s.paused) return "Paused";
  if (!s.open) return "Closed feed";
  if (s.diesel && !s.fuel && (!s.refill || s.cash < 6000n)) return "Fuel";
  if (s.service) return "Service";
  if (s.overheat) return "Heat";
  if (s.time % 1800 >= 1770) return "Rockfall";
  if (s.stock === c.max) return "Storage";
  if (!c.take) return "Hand crank";
  if (s.layout === "drift" && s.cash < 20n) return "Overburden";
  const values = {
    Drill: c.take,
    Screen: c.sort,
    Rail: c.ship,
    Furnace: c.melt,
    Power: Math.trunc(c.watts / 2),
  };
  if (s.heat)
    values.Cooling = Math.trunc(
      c.cooling / (s.research.includes("ceramics") ? 2 : 3),
    );
  const min = Math.min(...Object.values(values));
  return Object.keys(values)
    .filter((k) => values[k] === min)
    .join(" + ");
}
function operate(s, kind, arg) {
  const c = capacity(s);
  switch (kind) {
    case "crank": {
      check(s.raw < c.max, "bin full");
      const n = s.program === "hands" && s.raw + 1 < c.max ? 2 : 1;
      s.raw += n;
      s.mined += n;
      break;
    }
    case "sell":
      check(s.raw, "sale");
      change(s, s.raw * 200);
      s.sold += s.raw;
      s.raw = 0;
      break;
    case "buy":
      check(
        Object.hasOwn(costs, arg) &&
          s.level[arg] < (arg === "drill" ? 12 : arg === "shed" ? 8 : 10),
        "level",
      );
      change(s, -costs[arg] * 2 ** s.level[arg]++);
      break;
    case "feed":
      check(!s.config.sealed, "sealed");
      s.open = !s.open;
      break;
    case "ship":
      s.auto = !s.auto;
      break;
    case "dispatch":
      check(s.stock, "empty stock");
      change(s, s.stock * quote(s));
      s.spot += s.stock;
      s.shipped += s.stock;
      s.stock = 0;
      break;
    case "pause":
      s.paused = !s.paused;
      break;
    case "speed":
      check([1, 2, 4].includes(arg), "speed");
      s.speed = arg;
      break;
    case "layout":
      check(
        s.stage >= 1 &&
          s.layout !== arg &&
          ["bench", "drift", "loop", "clean"].includes(arg),
        "layout",
      );
      change(s, -4000);
      if (arg === "clean") s.dust *= 2;
      if (s.layout === "clean") s.dust = Math.trunc(s.dust / 2);
      s.layout = arg;
      s.service = 5;
      break;
    case "order":
      check(
        s.stage >= 1 &&
          !s.order &&
          Object.hasOwn(contracts, arg) &&
          (arg !== "glass" || s.stage >= 3),
        "contract",
      );
      s.order = {
        key: arg,
        remaining: contracts[arg][0],
        deadline: s.time + contracts[arg][2],
      };
      break;
    case "crew":
      check(
        s.stage >= 1 &&
          s.crew !== arg &&
          ["solo", "miners", "robots"].includes(arg) &&
          (arg !== "robots" || s.research.includes("robotics")),
        "crew",
      );
      change(s, arg === "miners" ? -6000 : arg === "robots" ? -30000 : 0);
      s.crew = arg;
      break;
    case "study":
      check(
        s.stage >= 2 &&
          !s.research.includes(arg) &&
          Object.hasOwn(research, arg),
        "study",
      );
      change(s, -research[arg]);
      s.research.push(arg);
      break;
    case "trip":
      check(
        s.stage >= 2 &&
          !s.expedition &&
          Object.hasOwn(exploration, arg) &&
          !s.discoveries.includes(arg),
        "trip",
      );
      change(s, -exploration[arg][0]);
      s.expedition = {
        key: arg,
        arrival:
          s.time +
          exploration[arg][1] / (s.research.includes("routes") ? 2 : 1),
      };
      break;
    case "fuel":
      check(s.fuel < 3600, "tank");
      change(s, -6000);
      s.fuel = Math.min(3600, s.fuel + 600);
      break;
    case "diesel":
      check(!s.config.fuel, "diesel");
      s.diesel = !s.diesel;
      break;
    case "refill":
      check(s.research.includes("robotics"), "refill");
      s.refill = !s.refill;
      break;
    case "repair":
      check(s.wear >= 30, "service");
      change(s, -1200);
      s.wear = 0;
      s.service = 3;
      break;
    case "broker":
      check(s.stage >= 4, "broker");
      s.broker = !s.broker;
      break;
    case "prestige": {
      check(
        s.finished !== null && ["steam", "credit", "hands"].includes(arg),
        "charter",
      );
      const list = [
        "First strike",
        "Prospector",
        "Foundry",
        "Supplier",
        "Pathfinder",
        "Gem eye",
        "Deep Bell",
        "Challenge cleared",
        "New dawn",
      ];
      const found = [
        s.mined,
        s.sold >= 30,
        s.shipped >= 60,
        s.contracts,
        s.returns,
        s.rich >= 100,
        true,
        s.result !== null && s.result >= 0,
        s.prestige,
      ];
      const badges = [
        ...new Set([...s.badges, ...list.filter((_, i) => found[i])]),
      ];
      Object.assign(s, origin(s.config), {
        badges,
        program: arg,
        prestige: s.prestige + 1,
      });
      if (arg === "credit") change(s, 25000);
      if (arg === "hands") s.level.drill = 1;
      break;
    }
    default:
      throw Error("Reference unknown command " + kind);
  }
  unlock(s);
  s.history.push([s.time, kind, arg ?? null]);
}
function dispatch(s, price) {
  let count = 0;
  if (s.order) {
    const task = s.order;
    while (s.stock && task.remaining) {
      s.stock--;
      task.remaining--;
      count++;
      change(s, contracts[task.key][1]);
    }
    if (task.remaining === 0) {
      s.history.push([s.time, "delivered", task.key]);
      s.contracts++;
      s.order = null;
    }
  }
  if (s.auto && (!s.broker || price >= 600)) {
    s.spot += s.stock;
    count += s.stock;
    change(s, s.stock * price);
    s.stock = 0;
  }
  s.shipped += count;
  s.last[4] = count;
}
function units(s, c) {
  const flow = s.last;
  let watts = c.watts;
  const reserve = s.open && (s.feed > 0 || s.transit[0] > 0) && s.stock < c.max;
  while (flow[0] < c.take && s.raw < c.max && watts > Number(reserve)) {
    if (s.layout === "drift") {
      if (s.cash < 20n) break;
      change(s, -20);
    }
    s.raw++;
    s.mined++;
    watts--;
    flow[0]++;
  }
  while (s.raw && s.sorted < c.max && flow[1] < c.sort) {
    s.raw--;
    s.sorted++;
    s.screened++;
    flow[1]++;
  }
  while (s.transit[0] && s.feed < c.max) {
    s.feed++;
    s.transit[0]--;
  }
  if (!s.transit[0]) {
    s.transit.splice(0, 1);
    if (s.transit.length < c.delay) {
      while (s.transit.length < c.delay) s.transit.push(0);
      while (flow[2] < c.ship && s.sorted) {
        s.sorted--;
        s.hauled++;
        s.transit[c.delay - 1]++;
        flow[2]++;
      }
    }
  }
  const free = c.max - s.stock;
  while (s.open && s.feed && flow[3] < free && watts && flow[3] < c.melt) {
    watts--;
    s.feed--;
    s.melted++;
    flow[3]++;
    s.dust++;
    if (s.dust === (s.layout === "clean" ? 10 : 5)) {
      s.waste++;
      s.dust = 0;
      continue;
    }
    s.stock++;
    s.bars++;
    s.grade++;
    if (s.grade === (s.discoveries.includes("ridge") ? 3 : 4)) {
      s.grade = 0;
      s.rich++;
      change(s, s.research.includes("assay") ? 400 : 200);
    }
  }
  s.wear += (flow[0] + flow[3]) * (s.config.brittle ? 2 : 1);
  if (s.wear >= 360) {
    s.service = 8;
    s.wear = 0;
  }
}
function second(s) {
  const price = quote(s);
  const weather = [0, 1, 0, -1][Math.trunc(s.time / 600) % 4];
  const outage = s.time % 1800 >= 1770;
  if (s.order && s.time === s.order.deadline) {
    s.history.push([s.time, "expired", s.order.key]);
    s.expired++;
    s.order = null;
  }
  if (s.expedition && s.time === s.expedition.arrival) {
    s.history.push([s.time, "returned", s.expedition.key]);
    if (s.expedition.key === "ridge") s.grade = Math.trunc((s.grade * 3) / 4);
    s.discoveries.push(s.expedition.key);
    s.returns++;
    s.expedition = null;
  }
  s.time++;
  const c = capacity(s);
  const active = !outage && !s.service && !s.overheat && s.level.drill > 0;
  s.last = [0, 0, 0, 0, 0];
  if (s.service) s.service--;
  if (s.overheat) s.overheat--;
  if (!outage && s.diesel && !s.fuel && s.refill && s.cash >= 6000n && active) {
    change(s, -6000);
    s.fuel = 600;
  }
  if (active && (!s.diesel || s.fuel)) {
    if (s.diesel) s.fuel--;
    units(s, c);
  }
  s.heat +=
    weather -
    c.cooling +
    s.last[0] * (s.layout === "drift" ? 2 : 1) +
    s.last[3] * (s.research.includes("ceramics") ? 1 : 2);
  if (s.heat < 0) s.heat = 0;
  if (s.heat >= 100) {
    s.heat = 80;
    s.overheat = 12;
  }
  dispatch(s, price);
  if (s.time % 120 === 0) s.spot = 0;
  unlock(s);
}
export function reference(s, kind, arg) {
  if (kind === "advance") {
    check(
      Number.isSafeInteger(arg) && arg >= 0 && s.time + arg <= 31536000,
      "clock",
    );
    if (!s.paused) for (let i = 0; i < arg; i++) second(s);
  } else operate(s, kind, arg);
  if (s.history.length > 512) s.history.splice(0, s.history.length - 512);
  return s;
}
