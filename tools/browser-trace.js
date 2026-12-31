import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { parse } from "../src/save.js";
import { origin, reference, limit } from "./oracle.js";
import { demo } from "./ledger.js";

// Replay the operator demo as browser actions. Only clocks are controlled.
// Read each resulting checkpoint from browser storage and never inject state.
export async function browserTrace(context, path) {
  const page = await context.newPage();
  const start = 1800000000000;
  const record = demo();
  const expected = origin(record.config);
  const trace = [];
  const state = async () =>
    parse(
      await page.evaluate(() =>
        localStorage.getItem(localStorage.getItem("ore-hours.head")),
      ),
    );
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.clock.install({ time: new Date(start - 1000) });
    await page.clock.pauseAt(new Date(start));
    await page.goto(pathToFileURL(path).href);
    await page.evaluate(() =>
      document.querySelector("[data-page=office]").click(),
    );
    let head = await state();
    assert.deepEqual(head.s, expected);
    for (const { command } of record.ledger) {
      const [time, kind, arg] = command;
      if (kind === "advance") {
        await page.clock.fastForward(arg * 1000);
        reference(expected, "advance", arg);
      } else if (kind === "offline") {
        const wall = head.wall;
        const now = wall + 259200000;
        await page.clock.setSystemTime(new Date(now));
        await page.reload();
        reference(expected, "advance", 259200);
        assert.equal((await state()).wall, now);
        await page.evaluate(() =>
          document.querySelector("[data-page=office]").click(),
        );
      } else {
        await page.evaluate(
          ([kind, arg]) => {
            const button = Array.from(
              document.querySelectorAll("[data-act]"),
            ).find(
              (b) =>
                b.dataset.act === kind &&
                (arg === null || b.dataset.arg === arg),
            );
            if (!button || button.disabled)
              throw Error("Unavailable action " + kind + " " + arg);
            button.click();
          },
          [kind, arg],
        );
        reference(expected, kind, arg);
      }
      head = await state();
      assert.deepEqual(head.s, expected, "checkpoint " + time + " " + kind);
      const displayed = await page.locator("#limit").textContent();
      assert.equal(displayed, "Limit · " + limit(expected));
      trace.push({
        command:
          kind === "offline"
            ? [time, kind, [head.wall - 259200000, head.wall]]
            : command,
        wall: head.wall,
        revision: head.revision,
        limit: displayed.slice(8),
        state: head.s,
      });
    }
    assert.deepEqual(errors, []);
    return trace;
  } finally {
    await page.close();
  }
}
