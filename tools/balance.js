import { play, policies } from "./strategy.js";
import { standard, scenarios } from "../src/challenge.js";
import { keys } from "../src/rules.js";

const routes = Object.keys(policies);
const variants = [standard, ...scenarios];
const horizon = 3600;
function run(route, seed, skip = "") {
  const base = variants[seed % 4];
  // Use the four published presets for seeds 0..79. The remaining
  // cohorts vary geology and timing while keeping each matchup paired.
  const cohort = Math.floor(seed / 80);
  const config = cohort
    ? {
        ...base,
        bins: base.bins + cohort * 2,
        delay: Math.max(1, base.delay + (cohort % 3) - 1),
        cooling: base.cooling + (cohort % 2),
        power: base.power + (cohort % 3),
      }
    : base;
  const cadence = 5 + (Math.floor(seed / 4) % 20);
  const { s, first, blocked, counts, longest } = play(route, config, {
    seed,
    cadence,
    horizon,
    skip,
  });
  return {
    route,
    seed,
    config,
    cadence,
    first,
    finished: s.finished,
    challenge: s.result,
    shipped: s.shipped,
    blocked,
    longest,
    cash: s.cash,
    spent: s.spent,
    counts,
  };
}
export function statistics(rows) {
  const sorted = rows.map((r) => r.finished ?? horizon).sort((a, b) => a - b);
  const mean = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  const variance =
    sorted.reduce((sum, n) => sum + (n - mean) ** 2, 0) / sorted.length;
  return {
    sessions: rows.length,
    finished: rows.filter((r) => r.finished !== null).length,
    firstStageMedian: rows.map((r) => r.first).sort((a, b) => a - b)[
      Math.floor(rows.length / 2)
    ],
    min: sorted[0],
    p50: sorted[Math.floor(sorted.length * 0.5)],
    p90: sorted[Math.floor(sorted.length * 0.9)],
    max: sorted.at(-1),
    mean: Math.round(mean * 100) / 100,
    sd: Math.round(Math.sqrt(variance) * 100) / 100,
    challengeWins: rows.filter((r) => r.challenge !== null && r.challenge >= 0)
      .length,
    maxIdleTotal: Math.max(...rows.map((r) => r.blocked)),
    longestIdle: Math.max(...rows.map((r) => r.longest)),
    medianCash: rows
      .map((r) => r.cash)
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))[
      Math.floor(rows.length / 2)
    ],
  };
}
export function balance() {
  const rows = [];
  const byRoute = {};
  const omit = {};
  for (const route of routes) {
    const results = Array.from({ length: 768 }, (_, seed) => run(route, seed));
    rows.push(...results);
    byRoute[route] = statistics(results);
    omit[route] = {};
    for (const k of keys) {
      const base = results.slice(0, 16);
      const dropped = base.map((r) => run(route, r.seed, k));
      omit[route][k] = {
        runs: dropped.length,
        median: statistics(dropped).p50,
        changed: dropped.filter((r, i) => r.finished !== base[i].finished)
          .length,
        completed: dropped.filter((r) => r.finished !== null).length,
        delta: statistics(dropped).p50 - statistics(base).p50,
      };
    }
  }
  return { horizon, rows, byRoute, omit };
}
