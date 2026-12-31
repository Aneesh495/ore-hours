import { mine, advance, audit } from "./mine.js";
import { challenge } from "./challenge.js";
import { layouts, orders, trips, programs, studies } from "./operations.js";
import {
  VERSION,
  decode,
  encode,
  requireRule,
  integer,
  OFFLINE_LIMIT,
  YEAR,
  equipment,
  keys,
  MineError,
} from "./rules.js";

export const MAX_SAVE = 256 * 1024;
const valid = (ok) => requireRule(ok, "SAVE", "Invalid save contents.");
const exact = (value, fields) =>
  valid(
    value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.keys(value).length === fields.length &&
      fields.every((k) => Object.hasOwn(value, k)),
  );
const timestamp = (n) => integer(n, 0, Number.MAX_SAFE_INTEGER);
const unique = (arr, set) =>
  valid(
    Array.isArray(arr) &&
      new Set(arr).size === arr.length &&
      arr.every((k) => Object.hasOwn(set, k)),
  );
export function validate(s) {
  const template = mine();
  exact(s, Object.keys(template));
  valid(s.version === VERSION);
  challenge(s.config);
  exact(s.level, keys);
  for (const k of keys) valid(integer(s.level[k], 0, equipment[k].max));
  for (const [k, v] of Object.entries(template)) {
    if (typeof v === "number") valid(integer(s[k], 0, 1000000000));
    if (typeof v === "boolean") valid(typeof s[k] === "boolean");
    if (typeof v === "bigint")
      valid(typeof s[k] === "bigint" && s[k] >= 0n && s[k] < 10n ** 49n);
  }
  valid(
    s.time <= YEAR &&
      s.stage <= 5 &&
      s.heat < 100 &&
      s.wear < 360 &&
      s.fuel <= 3600 &&
      s.spot <= 5000 &&
      s.spot <= s.shipped &&
      s.service <= 8 &&
      s.overheat <= 12 &&
      s.grade < 4 &&
      s.dust < 10 &&
      s.prestige <= 100 &&
      [1, 2, 4].includes(s.speed) &&
      ["solo", "miners", "robots"].includes(s.crew) &&
      Object.hasOwn(layouts, s.layout) &&
      (s.program === null || Object.hasOwn(programs, s.program)),
  );
  valid(!s.config.sealed || s.open);
  valid(!s.config.fuel || s.diesel);
  valid(
    Array.isArray(s.transit) &&
      Array.isArray(s.last) &&
      s.last.length === 5 &&
      s.last.every((n) => integer(n, 0, 300)),
  );
  valid(
    s.finished === null ||
      (s.stage === 5 && s.shipped >= 5000 && integer(s.finished, 0, s.time)),
  );
  valid(s.result === null || s.result === -1 || integer(s.result, 0, s.time));
  unique(s.research, studies);
  unique(s.discoveries, trips);
  valid(s.returns === s.discoveries.length);
  valid(
    s.grade < (s.discoveries.includes("ridge") ? 3 : 4) &&
      s.dust < (s.layout === "clean" ? 10 : 5),
  );
  valid(!s.stage || s.sold + s.shipped >= 30);
  valid(s.stage < 2 || s.shipped >= 60);
  valid(s.stage < 3 || s.contracts >= 3);
  valid(s.stage < 4 || s.returns >= 2);
  valid(s.stage < 5 || s.shipped >= 1500);
  valid(s.finished !== null || s.stage < 5 || s.shipped < 5000);
  valid(
    s.result === null
      ? s.shipped < s.config.target &&
          (!s.config.deadline || s.time < s.config.deadline)
      : s.result === -1
        ? s.config.deadline > 0 && s.time >= s.config.deadline
        : s.shipped >= s.config.target,
  );
  valid(s.rich <= s.bars);
  valid(
    s.version === s.config.version &&
      (s.prestige === 0) === (s.program === null),
  );
  valid(
    s.stage >= 1 || (s.layout === "bench" && s.crew === "solo" && !s.order),
  );
  valid(
    s.stage >= 2 ||
      (!s.expedition && !s.research.length && !s.discoveries.length),
  );
  valid(s.stage >= 4 || !s.broker);
  valid((s.crew !== "robots" && !s.refill) || s.research.includes("robotics"));
  valid(
    s.level.drill > 0 || s.hauled + s.screened + s.melted + s.shipped === 0,
  );
  valid(
    s.transit.length >= s.config.delay &&
      s.transit.length <= s.config.delay + 2,
  );

  if (s.expedition !== null) {
    exact(s.expedition, ["key", "arrival"]);
    valid(
      Object.hasOwn(trips, s.expedition.key) &&
        !s.discoveries.includes(s.expedition.key) &&
        integer(s.expedition.arrival, s.time, s.time + 150),
    );
  }
  if (s.order !== null) {
    exact(s.order, ["key", "remaining", "deadline"]);
    valid(
      Object.hasOwn(orders, s.order.key) &&
        integer(s.order.remaining, 1, orders[s.order.key].amount) &&
        integer(s.order.deadline, s.time, s.time + 200),
    );
  }
  valid(
    Array.isArray(s.history) &&
      s.history.length <= 512 &&
      s.history.every(
        (row) =>
          Array.isArray(row) &&
          row.length === 3 &&
          integer(row[0], 0, s.time) &&
          typeof row[1] === "string" &&
          row[1].length < 32 &&
          (row[2] === null ||
            integer(row[2], 0, 5) ||
            (typeof row[2] === "string" && row[2].length < 32)),
      ),
  );
  valid(
    Array.isArray(s.badges) &&
      s.badges.length <= 12 &&
      s.badges.every((b) => typeof b === "string" && b.length < 30),
  );
  audit(s);
  return s;
}
// FNV-1a catches torn writes. Verification of economic claims uses replay.
export function checksum(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0");
}
export function resume(s, wall, now) {
  requireRule(timestamp(wall) && timestamp(now), "CLOCK", "Invalid timestamp.");
  const elapsed = Math.floor((now - wall) / 1000);
  const seconds = s.paused
    ? 0
    : Math.max(0, Math.min(OFFLINE_LIMIT, elapsed, YEAR - s.time));
  const before = s.income;
  advance(s, seconds);
  return {
    seconds,
    earned: s.income - before,
    rollback: now < wall,
    capped: elapsed > OFFLINE_LIMIT,
    wall: Math.max(now, wall),
  };
}
export function save(s, wall, prev = null, id = "local") {
  requireRule(timestamp(wall), "CLOCK", "Invalid timestamp.");
  const data = {
    version: VERSION,
    wall: Math.max(wall, prev?.wall || 0),
    id: prev?.id || id,
    revision: (prev?.revision || 0) + 1,
    parent: prev?.hash || null,
    s,
  };
  const payload = encode(data);
  const result = encode({ ...data, hash: checksum(payload) });
  requireRule(result.length <= MAX_SAVE, "SIZE", "Save exceeds 256 KiB.");
  return result;
}
export function parse(text) {
  requireRule(
    typeof text === "string" && text.length <= MAX_SAVE,
    "SIZE",
    "Expected a save under 256 KiB.",
  );
  let data;
  try {
    data = decode(text);
  } catch {
    throw new MineError("JSON", "Unreadable save.");
  }
  exact(data, ["version", "wall", "id", "revision", "parent", "s", "hash"]);
  const { hash, ...payload } = data;
  requireRule(data.version === VERSION, "VERSION", "Incompatible save.");
  requireRule(
    checksum(encode(payload)) === hash,
    "CHECKSUM",
    "Save checksum mismatch.",
  );
  valid(
    timestamp(data.wall) &&
      typeof data.id === "string" &&
      /^[a-zA-Z0-9-]{1,64}$/.test(data.id) &&
      integer(data.revision, 1, 1000000000) &&
      (data.revision === 1
        ? data.parent === null
        : typeof data.parent === "string" && /^[a-f0-9]{8}$/.test(data.parent)),
  );
  validate(data.s);
  return data;
}
export function read(text, now) {
  const data = parse(text);
  resume(data.s, data.wall, now);
  return data.s;
}
export function relation(here, other) {
  if (!here) return "new";
  if (here.hash === other.hash) return "duplicate";
  if (here.id !== other.id) return "different";
  if (other.parent === here.hash && other.revision === here.revision + 1)
    return "next";
  if (here.parent === other.hash || other.revision < here.revision)
    return "older";
  return "diverged";
}
