export const VERSION = 1;
export const YEAR = 365 * 86400;
export const OFFLINE_LIMIT = 72 * 3600;
export const stages = [
  {
    name: "Copper Hollow",
    depth: 18,
    goal: 30,
    objective: "Sell or ship 30 units",
  },
  { name: "Slate Crossing", depth: 82, goal: 60, objective: "Ship 60 ingots" },
  {
    name: "Ember Fault",
    depth: 230,
    goal: 3,
    objective: "Fulfill 3 contracts",
  },
  {
    name: "Salt Vault",
    depth: 510,
    goal: 2,
    objective: "Return from 2 expeditions",
  },
  {
    name: "Glass Reef",
    depth: 940,
    goal: 1500,
    objective: "Ship 1,500 ingots in total",
  },
  {
    name: "The Deep Bell",
    depth: 1600,
    goal: 5000,
    objective: "Ship 5,000 ingots in total",
  },
];
export const equipment = {
  drill: {
    name: "Motor drill",
    base: 1200,
    max: 12,
    stage: 0,
    detail: "+1 ore/s · needs 1 power",
  },
  sorter: {
    name: "Grizzly screen",
    base: 2500,
    max: 10,
    stage: 0,
    detail: "+2 screened ore/s",
  },
  rail: {
    name: "Rail cars",
    base: 3200,
    max: 10,
    stage: 0,
    detail: "+2 cargo/s",
  },
  kiln: {
    name: "Crucible",
    base: 4000,
    max: 10,
    stage: 0,
    detail: "+1 melt/s · needs 1 power",
  },
  shed: {
    name: "Ore bins",
    base: 1800,
    max: 8,
    stage: 0,
    detail: "+20 capacity per bin",
  },
  fan: {
    name: "Vent shaft",
    base: 4500,
    max: 10,
    stage: 0,
    detail: "+2 cooling/s",
  },
  grid: { name: "Dynamo", base: 5500, max: 10, stage: 0, detail: "+3 power/s" },
};
export const keys = Object.keys(equipment);
export const price = (s, k) =>
  BigInt(equipment[k].base) * 2n ** BigInt(s.level[k]);
export class MineError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "MineError";
    this.code = code;
  }
}
export function requireRule(ok, code, message) {
  if (!ok) throw new MineError(code, message);
}
export function integer(n, min, max) {
  return Number.isSafeInteger(n) && n >= min && n <= max;
}
export function dollars(cents) {
  const whole = cents / 100n;
  const fraction = (cents % 100n).toString().padStart(2, "0");
  if (whole < 1000000n)
    return "$" + whole.toLocaleString("en-US") + "." + fraction;
  const digits = whole.toString();
  return "$" + digits[0] + "." + digits.slice(1, 3) + "e" + (digits.length - 1);
}
export function encode(value) {
  return JSON.stringify(value, (_, v) =>
    typeof v === "bigint" ? { $cents: v.toString() } : v,
  );
}
export function decode(value) {
  return JSON.parse(value, (_, v) => {
    if (
      v &&
      typeof v === "object" &&
      Object.keys(v).length === 1 &&
      Object.hasOwn(v, "$cents")
    ) {
      requireRule(
        typeof v.$cents === "string" && /^(0|[1-9][0-9]{0,48})$/.test(v.$cents),
        "MONEY",
        "Invalid cents.",
      );
      return BigInt(v.$cents);
    }
    return v;
  });
}
