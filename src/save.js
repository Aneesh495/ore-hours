import { mine, act, advance, audit } from "./mine.js";
import {
  VERSION,
  decode,
  encode,
  requireRule,
  integer,
  OFFLINE_LIMIT,
} from "./rules.js";
export function resume(s, wall, now) {
  requireRule(
    integer(wall, 0, Number.MAX_SAFE_INTEGER) &&
      integer(now, 0, Number.MAX_SAFE_INTEGER),
    "CLOCK",
    "Invalid timestamp.",
  );
  const seconds = Math.min(
    OFFLINE_LIMIT,
    Math.max(0, Math.floor((now - wall) / 1000)),
  );
  advance(s, seconds);
  return seconds;
}
export function save(s, wall) {
  return encode({ version: VERSION, wall, s });
}
export function read(text, now) {
  const data = decode(text);
  requireRule(data.version === VERSION, "VERSION", "Incompatible save.");
  audit(data.s);
  resume(data.s, data.wall, now);
  return data.s;
}
