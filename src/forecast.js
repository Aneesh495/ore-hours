import { advance, act, capacity } from "./mine.js";
import { keys, equipment, price, YEAR } from "./rules.js";
import { market } from "./operations.js";

export function bottleneck(s) {
  const c = capacity(s);
  if (s.paused) return "Paused";
  if (!s.open) return "Closed feed";
  if (s.diesel && !s.fuel && (!s.refill || s.cash < 6000n)) return "Fuel";
  if (s.service) return "Service";
  if (s.overheat) return "Heat";
  if (market(s).outage) return "Rockfall";
  if (s.stock === c.bin) return "Storage";
  if (!c.drill) return "Hand crank";
  if (s.layout === "drift" && s.cash < 20n) return "Overburden";
  const limits = [
    ["Drill", c.drill],
    ["Screen", c.sorter],
    ["Rail", c.rail],
    ["Furnace", c.kiln],
    ["Power", Math.floor(c.power / 2)],
    ["Cooling", Math.floor(c.cooling / (1 + c.heat))],
  ];
  if (!s.heat) limits.pop();
  const min = Math.min(...limits.map(([, n]) => n));
  return limits
    .filter(([, n]) => n === min)
    .map(([name]) => name)
    .join(" + ");
}
export function projection(s, seconds = 60) {
  const copy = structuredClone(s);
  // Compare the next production minute even when the player is paused.
  copy.paused = false;
  advance(copy, Math.min(seconds, YEAR - copy.time));
  return {
    bars: copy.shipped - s.shipped,
    net: copy.cash - s.cash,
    mined: copy.mined - s.mined,
    heat: copy.heat,
    limit: bottleneck(copy),
  };
}
export function upgrades(s, seconds = 60) {
  const base = projection(s, seconds);
  const options = [];
  for (const k of keys) {
    if (s.level[k] >= equipment[k].max) continue;
    const copy = structuredClone(s);
    const cost = price(s, k);
    const affordable = s.cash >= cost;
    if (!affordable) continue;
    act(copy, "buy", k);
    const after = projection(copy, seconds);
    const gain = after.net + cost - base.net;
    options.push({
      key: k,
      cost,
      gain,
      netChange: after.net - base.net - cost,
      bars: after.bars - base.bars,
      limit: after.limit,
    });
  }
  options.sort((a, b) => {
    const diff = b.gain * a.cost - a.gain * b.cost;
    return diff > 0n ? 1 : diff < 0n ? -1 : 0;
  });
  return { base, options };
}
