import { demo, summary, run } from "./ledger.js";
import { replay } from "./replay.js";
import { play, policies } from "./strategy.js";
import { standard, challenge } from "../src/challenge.js";
import { encode, decode, requireRule } from "../src/rules.js";
import { readFileSync, writeFileSync, statSync } from "node:fs";
function read(path) {
  requireRule(
    statSync(path).size <= 8 * 1024 * 1024,
    "SIZE",
    "Input too large.",
  );
  return decode(readFileSync(path, "utf8"));
}
try {
  const [command = "demo", arg, path] = process.argv.slice(2);
  let record;
  if (command === "demo") {
    record = demo();
    replay(record);
    console.log(encode(summary(record)));
  } else if (command === "play") {
    requireRule(
      Object.hasOwn(policies, arg),
      "POLICY",
      "Choose heat, rail or feed.",
    );
    const config = path ? challenge(read(path)) : standard;
    record = run(config, play(arg, config, { trace: true }).log);
    replay(record);
    console.log(encode(summary(record)));
  } else if (command === "replay") {
    const s = replay(read(arg));
    console.log(
      encode({
        status: "verified",
        time: s.time,
        stage: s.stage,
        shipped: s.shipped,
        cash: s.cash,
      }),
    );
  } else
    throw Error(
      "Use demo, play <heat|rail|feed> [rules.json] or replay <ledger.json>.",
    );
  if (record && process.env.LEDGER)
    writeFileSync(process.env.LEDGER, encode(record), { flag: "wx" });
} catch (e) {
  console.error(
    encode({ status: "error", code: e.code || "INPUT", message: e.message }),
  );
  process.exitCode = 1;
}
