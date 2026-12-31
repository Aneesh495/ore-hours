import { integer, requireRule, VERSION } from "./rules.js";

export const standard = Object.freeze({
  version: VERSION,
  name: "Open pit",
  bins: 20,
  power: 4,
  delay: 3,
  cooling: 3,
  fuel: false,
  brittle: false,
  sealed: false,
  target: 5000,
  deadline: 0,
});
export const scenarios = [
  {
    ...standard,
    name: "Black ice",
    bins: 10,
    cooling: 2,
    delay: 5,
    brittle: true,
    target: 800,
    deadline: 1800,
  },
  {
    ...standard,
    name: "Last diesel",
    power: 6,
    fuel: true,
    bins: 12,
    target: 600,
    deadline: 1200,
  },
  {
    ...standard,
    name: "Long haul",
    delay: 8,
    sealed: true,
    target: 1200,
    deadline: 2400,
  },
];
export function challenge(input) {
  const allowed = Object.keys(standard);
  requireRule(
    input &&
      typeof input === "object" &&
      Object.keys(input).length === allowed.length &&
      allowed.every((k) => Object.hasOwn(input, k)) &&
      input.version === VERSION,
    "SCHEMA",
    "Expected a version 1 challenge.",
  );
  requireRule(
    typeof input.name === "string" &&
      /^[A-Za-z0-9][A-Za-z0-9 -]{0,29}$/.test(input.name),
    "NAME",
    "Use 1 to 30 letters, digits, spaces or hyphens.",
  );
  for (const [key, min, max] of [
    ["bins", 6, 100],
    ["power", 2, 16],
    ["delay", 1, 10],
    ["cooling", 1, 12],
    ["target", 30, 50000],
    ["deadline", 0, 86400],
  ]) {
    requireRule(
      integer(input[key], min, max),
      "RANGE",
      key + " must be an integer from " + min + " to " + max + ".",
    );
  }
  for (const key of ["fuel", "brittle", "sealed"])
    requireRule(
      typeof input[key] === "boolean",
      "FLAG",
      "Expected a switch for " + key + ".",
    );
  requireRule(
    !input.deadline ||
      input.deadline >=
        input.delay + Math.ceil(input.target / Math.min(input.power, 12)),
    "DEADLINE",
    "Allow time for transport and output.",
  );
  requireRule(
    !(input.fuel && input.brittle && input.cooling === 1),
    "MIX",
    "Raise cooling for a brittle diesel mine.",
  );
  return Object.fromEntries(allowed.map((k) => [k, input[k]]));
}
