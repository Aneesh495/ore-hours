import { requireRule, stages } from "./rules.js";
export const layouts = {
  bench: { name: "Bench cut", note: "Balanced line. No surcharge." },
  drift: {
    name: "Drift tunnel",
    note: "+2 drill, +1 heat per cut, 20¢ per ore.",
  },
  loop: {
    name: "Return loop",
    note: "+3 rail, +1 cooling, 2 extra travel seconds.",
  },
  clean: { name: "Clean room", note: "Half the slag, +2 melt, −1 drill." },
};
export const studies = {
  assay: {
    name: "Assay lab",
    note: "Double the rich-grade bonus.",
    cost: 50000n,
  },
  ceramics: {
    name: "Firebrick",
    note: "Reduce kiln heat by one per melt.",
    cost: 70000n,
  },
  robotics: {
    name: "Servo rigs",
    note: "Unlock robot crew and automatic refueling.",
    cost: 85000n,
  },
  routes: {
    name: "Survey maps",
    note: "Expeditions take half the time.",
    cost: 60000n,
  },
};
export const trips = {
  spring: {
    name: "Blue spring",
    note: "Bring back a coolant pump. +2 cooling.",
    duration: 90,
    price: 12000n,
  },
  ridge: {
    name: "Red ridge",
    note: "Mark a rich vein. Rich ore every third bar.",
    duration: 120,
    price: 18000n,
  },
  vent: {
    name: "Steam vent",
    note: "Install a turbine. +3 power.",
    duration: 150,
    price: 20000n,
  },
};
export const programs = {
  hands: { name: "Guild charter", note: "Two ore per crank and a free motor." },
  credit: {
    name: "Merchant charter",
    note: "Start with $250. Ship for 50¢ more per bar.",
  },
  steam: { name: "Steam charter", note: "Permanent +2 power and cooling." },
};
export const orders = {
  smith: { name: "Ivo · Toolsmith", amount: 24, rate: 800n, seconds: 90 },
  bridge: { name: "Mara · Bridgeworks", amount: 96, rate: 1000n, seconds: 180 },
  glass: { name: "Nell · Glassworks", amount: 180, rate: 1300n, seconds: 200 },
};
export const due = (s) =>
  [s.sold + s.shipped, s.shipped, s.contracts, s.returns, s.shipped, s.shipped][
    s.stage
  ];
export function milestones(s) {
  while (s.stage < 5 && due(s) >= stages[s.stage].goal) {
    s.stage++;
    s.history.push([s.time, "stage", s.stage]);
  }
  if (s.finished === null && s.stage === 5 && s.shipped >= stages[5].goal) {
    s.finished = s.time;
    s.history.push([s.time, "deep", s.stage]);
  }
  if (s.result === null && s.shipped >= s.config.target) s.result = s.time;
  if (s.result === null && s.config.deadline && s.time >= s.config.deadline)
    s.result = -1;
}
export function market(s) {
  const season = Math.floor(s.time / 600) % 4;
  const phase = Math.floor(s.time / 120) % 4;
  return {
    season: ["Thaw", "Dry season", "Monsoon", "Frost"][season],
    price:
      [500, 430, 620, 550][phase] +
      (s.program === "credit" ? 50 : 0) -
      (s.spot >= 180 ? 80 : 0),
    heat: [0, 1, 0, -1][season],
    outage: s.time % 1800 >= 1770,
  };
}
export function rewards(s) {
  const badges = [];
  if (s.mined >= 1) badges.push("First strike");
  if (s.sold >= 30) badges.push("Prospector");
  if (s.shipped >= 60) badges.push("Foundry");
  if (s.contracts) badges.push("Supplier");
  if (s.returns) badges.push("Pathfinder");
  if (s.rich >= 100) badges.push("Gem eye");
  if (s.finished !== null) badges.push("Deep Bell");
  if (s.result >= 0 && s.result !== null) badges.push("Challenge cleared");
  if (s.prestige) badges.push("New dawn");
  return badges;
}
export function pay(s, amount) {
  requireRule(s.cash >= amount, "FUNDS", "Sell ore or ship ingots first.");
  s.cash -= amount;
  s.spent += amount;
}
export function earn(s, amount) {
  s.cash += amount;
  s.income += amount;
}
export function work(s, kind, arg) {
  switch (kind) {
    case "layout":
      requireRule(
        s.stage >= 1 && Object.hasOwn(layouts, arg) && s.layout !== arg,
        "LAYOUT",
        "Choose another layout after reaching Slate Crossing.",
      );
      pay(s, 4000n);
      const before = s.layout === "clean" ? 10 : 5;
      const after = arg === "clean" ? 10 : 5;
      s.dust = Math.floor((s.dust * after) / before);
      s.layout = arg;
      s.service = 5;
      break;
    case "study":
      requireRule(
        s.stage >= 2 &&
          Object.hasOwn(studies, arg) &&
          !s.research.includes(arg),
        "STUDY",
        "Research unavailable.",
      );
      pay(s, studies[arg].cost);
      s.research.push(arg);
      break;
    case "crew":
      requireRule(
        s.stage >= 1 &&
          ["solo", "miners", "robots"].includes(arg) &&
          s.crew !== arg &&
          (arg !== "robots" || s.research.includes("robotics")),
        "CREW",
        "Crew unavailable.",
      );
      pay(s, arg === "solo" ? 0n : arg === "miners" ? 6000n : 30000n);
      s.crew = arg;
      break;
    case "trip":
      requireRule(
        s.stage >= 2 &&
          Object.hasOwn(trips, arg) &&
          !s.expedition &&
          !s.discoveries.includes(arg),
        "TRIP",
        "Finish the current trip or choose new ground.",
      );
      pay(s, trips[arg].price);
      s.expedition = {
        key: arg,
        arrival:
          s.time +
          trips[arg].duration / (s.research.includes("routes") ? 2 : 1),
      };
      break;
    case "order":
      requireRule(
        s.stage >= 1 && Object.hasOwn(orders, arg) && !s.order,
        "ORDER",
        "Finish the current contract first.",
      );
      requireRule(
        arg !== "glass" || s.stage >= 3,
        "ORDER",
        "Reach Salt Vault first.",
      );
      s.order = {
        key: arg,
        remaining: orders[arg].amount,
        deadline: s.time + orders[arg].seconds,
      };
      break;
    case "fuel":
      requireRule(s.fuel < 3600, "FUEL", "Tank full.");
      pay(s, 6000n);
      s.fuel = Math.min(3600, s.fuel + 600);
      break;
    case "diesel":
      requireRule(!s.config.fuel, "DIESEL", "This challenge requires diesel.");
      s.diesel = !s.diesel;
      break;
    case "refill":
      requireRule(
        s.research.includes("robotics"),
        "REFILL",
        "Study servo rigs first.",
      );
      s.refill = !s.refill;
      break;
    case "repair":
      requireRule(s.wear >= 30, "WEAR", "Service at 30 wear or higher.");
      pay(s, 1200n);
      s.wear = 0;
      s.service = 3;
      break;
    case "broker":
      requireRule(s.stage >= 4, "BROKER", "Reach Glass Reef first.");
      s.broker = !s.broker;
      break;
    default:
      requireRule(false, "ACTION", "Unknown action.");
  }
}
export function jobs(s) {
  if (s.order && s.time >= s.order.deadline) {
    s.history.push([s.time, "expired", s.order.key]);
    s.expired++;
    s.order = null;
  }
  if (s.expedition && s.time >= s.expedition.arrival) {
    if (s.expedition.key === "ridge") s.grade = Math.floor((s.grade * 3) / 4);
    s.discoveries.push(s.expedition.key);
    s.history.push([s.time, "returned", s.expedition.key]);
    s.expedition = null;
    s.returns++;
  }
}
export function ship(s, quote) {
  let amount = 0;
  if (s.order) {
    const order = orders[s.order.key];
    amount = Math.min(s.order.remaining, s.stock);
    s.order.remaining -= amount;
    s.stock -= amount;
    s.shipped += amount;
    earn(s, order.rate * BigInt(amount));
    if (!s.order.remaining) {
      s.history.push([s.time, "delivered", s.order.key]);
      s.order = null;
      s.contracts++;
    }
  }
  if (s.auto && (!s.broker || quote >= 600)) {
    amount += s.stock;
    s.spot += s.stock;
    s.shipped += s.stock;
    earn(s, BigInt(quote) * BigInt(s.stock));
    s.stock = 0;
  }
  return amount;
}
