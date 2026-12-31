import { market } from "./operations.js";

// A repeated boundary has the same future only when the entire pipeline,
// thermal state and seasonal phase agree. Money can affect the next cut.
const totals = [
  "mined",
  "screened",
  "hauled",
  "melted",
  "bars",
  "shipped",
  "waste",
  "rich",
];
const money = ["income", "spent", "cash"];
function signature(s) {
  return [
    s.time % 7200,
    s.spot,
    s.raw,
    s.sorted,
    s.feed,
    s.stock,
    s.transit.join(","),
    s.heat,
    s.wear,
    s.overheat,
    s.service,
    s.dust,
    s.grade,
    s.fuel,
    s.last.join(","),
  ].join("|");
}
export function cycle(s, left, seen) {
  if (
    s.order ||
    s.expedition ||
    s.finished === null ||
    s.result === null ||
    s.diesel ||
    s.layout === "drift"
  )
    return 0;
  const key = signature(s);
  const prior = seen.get(key);
  if (!prior) {
    if (seen.size < 4096)
      seen.set(key, {
        time: s.time,
        totals: totals.map((k) => s[k]),
        money: money.map((k) => s[k]),
      });
    return 0;
  }
  const interval = s.time - prior.time;
  const repeat = Math.floor(left / interval);
  if (!repeat) return 0;
  totals.forEach((k, i) => (s[k] += (s[k] - prior.totals[i]) * repeat));
  money.forEach((k, i) => (s[k] += (s[k] - prior.money[i]) * BigInt(repeat)));
  s.time += interval * repeat;
  return interval * repeat;
}

// If a tick is an identity on every buffer, a run of identical ticks
// ends at the first thermal trip, service, market change or milestone.
export function idle(s, left) {
  if (
    s.order ||
    s.expedition ||
    s.overheat ||
    s.service ||
    s.heat ||
    s.stock ||
    s.last.some(Boolean)
  )
    return 0;
  if (s.result === null && s.config.deadline) return 0;
  const dry = s.diesel && !s.fuel && (!s.refill || s.cash < 6000n);
  const empty = !s.level.drill;
  const full =
    !s.open &&
    s.raw === s.config.bins + s.level.shed * 20 &&
    s.sorted === s.raw &&
    s.feed === s.raw &&
    s.transit[0] > 0 &&
    !s.diesel;
  if (!dry && !empty && !full) return 0;
  if (!dry && s.diesel && !empty) return 0;
  if ((s.time % 120) + left >= 120) s.spot = 0;
  s.time += left;
  return left;
}

export function span(s, c, previous, left) {
  if (
    left < 2 ||
    s.order ||
    s.expedition ||
    s.diesel ||
    s.layout === "drift" ||
    s.service ||
    s.overheat ||
    s.finished === null ||
    s.result === null ||
    s.stock ||
    s.heat >= 100
  )
    return 0;
  const [drill, screen, haul, melt] = s.last;
  if (
    !drill ||
    drill !== screen ||
    screen !== haul ||
    haul !== melt ||
    s.transit.some((n) => n !== haul)
  )
    return 0;
  if (
    s.raw !== previous.raw ||
    s.sorted !== previous.sorted ||
    s.feed !== previous.feed ||
    s.stock !== previous.stock ||
    s.transit.length !== c.delay
  )
    return 0;
  const weather = market(s);
  if (weather.outage || !s.auto || (s.broker && weather.price < 600)) return 0;
  const rate = drill + melt * c.heat - c.cooling + weather.heat;
  const heatLimit = rate > 0 ? Math.floor((99 - s.heat) / rate) : left;
  const wearRate = c.wear * (drill + melt);
  const wearLimit = wearRate ? Math.floor((359 - s.wear) / wearRate) : left;
  const demandLimit = s.spot >= 180 ? left : Math.ceil((180 - s.spot) / melt);
  const n = Math.min(
    demandLimit,
    left,
    120 - (s.time % 120),
    1770 - (s.time % 1800),
    heatLimit,
    wearLimit,
  );
  if (n < 2) return 0;
  s.time += n;
  s.heat = Math.max(0, s.heat + rate * n);
  s.wear += wearRate * n;
  s.mined += drill * n;
  s.screened += screen * n;
  s.hauled += haul * n;
  const count = melt * n;
  const slag = Math.floor((s.dust + count) / c.slag);
  s.dust = (s.dust + count) % c.slag;
  const bars = count - slag;
  const rich = Math.floor((s.grade + bars) / c.grade);
  s.grade = (s.grade + bars) % c.grade;
  s.melted += count;
  s.bars += bars;
  s.shipped += bars;
  s.spot = s.time % 120 ? s.spot + bars : 0;
  s.waste += slag;
  s.rich += rich;
  const earned = BigInt(
    bars * weather.price + rich * (s.research.includes("assay") ? 400 : 200),
  );
  s.income += earned;
  s.cash += earned;
  s.last[4] = melt - Number(s.dust < melt % c.slag) - Math.floor(melt / c.slag);
  return n;
}
