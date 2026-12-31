import { mine, act, advance, audit } from "../src/mine.js";
import { price } from "../src/rules.js";
import { standard } from "../src/challenge.js";
import { bottleneck } from "../src/forecast.js";

export const policies = {
  heat: {
    layout: "clean",
    crew: "miners",
    plan: [
      "drill",
      "fan",
      "grid",
      "drill",
      "sorter",
      "rail",
      "kiln",
      "fan",
      "grid",
      "drill",
      "kiln",
      "grid",
      "fan",
      "rail",
      "sorter",
    ],
    survey: ["spring", "vent"],
    study: "ceramics",
  },
  rail: {
    layout: "loop",
    crew: "robots",
    plan: [
      "drill",
      "kiln",
      "grid",
      "fan",
      "sorter",
      "drill",
      "kiln",
      "fan",
      "grid",
      "kiln",
      "rail",
      "sorter",
      "fan",
      "grid",
      "drill",
    ],
    survey: ["vent", "ridge"],
    study: "robotics",
  },
  feed: {
    layout: "drift",
    crew: "miners",
    plan: [
      "kiln",
      "fan",
      "grid",
      "kiln",
      "rail",
      "sorter",
      "fan",
      "grid",
      "drill",
      "fan",
      "kiln",
      "grid",
      "rail",
      "sorter",
      "fan",
    ],
    survey: ["spring", "ridge"],
    study: "assay",
  },
};
export function play(
  key,
  config = standard,
  { horizon = 3600, cadence = 10, trace = false, seed = 0, skip = "" } = {},
) {
  const s = mine(config);
  const route = policies[key];
  const log = [];
  const counts = {};
  function step(kind, arg) {
    act(s, kind, arg);
    if (trace) log.push([s.time, kind, arg ?? null]);
    if (kind === "buy") counts[arg] = (counts[arg] || 0) + 1;
  }
  for (let i = 0; i < 6; i++) step("crank");
  step("sell");
  step("buy", "drill");
  let cursor = 0;
  let first = null;
  let blocked = 0;
  let last = 0;
  let longest = 0;
  let idle = 0;
  while (s.time < horizon && s.finished === null) {
    if (s.stage >= 1 && !s.order && s.contracts < 3) step("order", "smith");
    if (s.stage >= 1 && s.layout === "bench" && s.cash >= 4000n)
      step("layout", route.layout);
    if (s.stage >= 2 && !s.expedition && s.returns < 2 && s.cash >= 20000n)
      step("trip", route.survey[s.returns]);
    if (s.stage >= 2 && !s.research.length && s.cash >= 85000n)
      step("study", route.study);
    if (
      s.stage >= 2 &&
      s.crew === "solo" &&
      s.cash >= 30000n &&
      (route.crew === "miners" || s.research.includes("robotics"))
    )
      step("crew", route.crew);
    if (s.diesel && s.fuel < cadence && s.cash >= 6000n) step("fuel");
    if (s.diesel && s.research.includes("robotics") && !s.refill)
      step("refill");
    while (route.plan[cursor] === skip) cursor++;
    const choice = route.plan[cursor];
    if (choice && s.cash >= price(s, choice)) {
      step("buy", choice);
      cursor++;
    }
    const duration = Math.min(
      horizon - s.time,
      cadence + ((seed + s.time) % 3),
    );
    if (trace) log.push([s.time, "advance", duration]);
    advance(s, duration);
    if (s.stage >= 1 && first === null)
      first = s.history.find((r) => r[1] === "stage")?.[0];
    if (s.shipped === last) {
      blocked += duration;
      idle += duration;
      longest = Math.max(longest, idle);
    } else idle = 0;
    last = s.shipped;
  }
  audit(s);
  return { s, log, counts, first, blocked, longest, limit: bottleneck(s) };
}
