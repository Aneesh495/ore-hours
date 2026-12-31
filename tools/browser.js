import { chromium, firefox, webkit } from "playwright-core";
import { pathToFileURL } from "node:url";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { parse, save as encodeSave } from "../src/save.js";
import { play } from "./strategy.js";
import { measureAudio } from "./audio-check.js";
import { checkStudy } from "./playtest-check.js";
import { browserTrace } from "./browser-trace.js";
import { verifyTrace } from "./browser-proof.js";
import { demo } from "./ledger.js";
import { encode } from "../src/rules.js";
const path = process.argv[2] || "dist/Ore-Hours.html";
const executablePath =
  process.env.CHROME ||
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find(existsSync);
const name = process.env.BROWSER || "chromium";
const engine = { chromium, firefox, webkit }[name];
assert.ok(engine, "Choose chromium, firefox or webkit.");
const browser = await engine.launch({
  executablePath: name === "chromium" ? executablePath : undefined,
  headless: true,
});
const errors = [];
const shots = process.env.SHOTS || "dist";
const prefix = name === "chromium" ? "" : name + "-";
mkdirSync(shots, { recursive: true });
try {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    // WebKit's offline switch also blocks local file navigation.
    offline: name !== "webkit",
    acceptDownloads: true,
  });
  await context.route(/^https?:/, (route) => route.abort());
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.padButtons = Array.from({ length: 17 }, () => ({ pressed: false }));
    Object.defineProperty(navigator, "getGamepads", {
      value: () => {
        window.readPad = window.padButtons.map((b) => b.pressed);
        return [{ index: 0, buttons: window.padButtons, axes: [0, 0] }];
      },
    });
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (req) => {
    if (req.url().startsWith("http")) errors.push(req.url());
  });
  page.on("dialog", async (d) => d.accept());
  const click = (id) => page.locator("#" + id).click();
  const text = (id) => page.locator("#" + id).textContent();
  const state = async () =>
    parse(
      await page.evaluate(() =>
        localStorage.getItem(localStorage.getItem("ore-hours.head")),
      ),
    ).s;
  await page.goto(pathToFileURL(path).href);
  await page.locator("#buy-drill").waitFor();
  assert.equal(await text("cash"), "$0.00");
  await page.screenshot({
    path: shots + "/" + prefix + "first.png",
    fullPage: true,
  });
  assert.equal(await text("dispatch"), "Ship now");
  const sound = await measureAudio(page);
  await click("sound");
  await page.waitForFunction(
    () => document.querySelector("#music").currentTime > 0,
  );
  await page.locator("#crank").focus();
  await page.keyboard.press("Space");
  await page.waitForFunction(
    () => document.querySelector("#effect").currentTime > 0,
  );
  await click("sound");
  assert.equal(await text("sound"), "Sound off");
  await page.locator("#crank").focus();
  await page.waitForFunction(
    () => document.querySelector("#shift").textContent !== "00:00:00",
  );
  assert.equal((await state()).raw, 1);
  await page.keyboard.press("p");
  await page.evaluate(() => (window.padButtons[0].pressed = true));
  await page.waitForFunction(() =>
    document.querySelector("#sell").textContent.startsWith("Sell 2 "),
  );
  await page.evaluate(() => (window.padButtons[0].pressed = false));
  for (let i = 0; i < 4; i++) await page.keyboard.press("Space");
  const tap = async (index) => {
    await page.evaluate((i) => (window.padButtons[i].pressed = true), index);
    await page.waitForFunction((i) => window.readPad[i], index);
    await page.evaluate((i) => (window.padButtons[i].pressed = false), index);
    await page.waitForFunction((i) => !window.readPad[i], index);
  };
  await tap(13);
  assert.equal(await page.evaluate(() => document.activeElement.id), "sell");
  await tap(0);
  await tap(1);
  assert.equal(await text("cash"), "$12.00");
  await click("buy-drill");
  await click("speed");
  await click("speed");
  await click("pause");
  await page.waitForFunction(
    () => document.querySelector("#rate").textContent !== "0 ingots shipped",
  );
  await click("pause");
  assert.match(await text("forecast"), /After resuming/);
  await click("feed");
  const closed = await state();
  assert.equal(closed.open, false);
  assert.ok(closed.shipped > 0);
  await page.reload();
  assert.deepEqual(await state(), closed);
  await click("settings");
  await click("motion");
  assert.ok(
    await page.evaluate(() => document.body.classList.contains("reduce")),
  );
  const pending = page.waitForEvent("download");
  await click("export");
  const file = await pending;
  const save = readFileSync(await file.path());
  const exported = parse(save.toString());
  assert.deepEqual(exported.s, closed);
  assert.equal(
    exported.hash,
    parse(
      await page.evaluate(() =>
        localStorage.getItem(localStorage.getItem("ore-hours.head")),
      ),
    ).hash,
  );
  await page.locator("#upload").setInputFiles({
    name: "duplicate.json",
    mimeType: "application/json",
    buffer: save,
  });
  await page.waitForFunction(() =>
    document.querySelector("#notice").textContent.includes("Already loaded"),
  );
  assert.deepEqual(await state(), closed);
  await page.locator("#rule-bins").fill("3");
  await page.locator("#editor button[type=submit]").click();
  assert.match(await text("notice"), /bins/);
  await page.locator("#rule-bins").fill("16");
  await page.locator("#rule-name").fill("Test drift");
  await page.locator("#editor button[type=submit]").click();
  assert.equal((await state()).config.bins, 16);
  assert.equal((await state()).config.name, "Test drift");
  await click("settings");
  await page.locator("#scenarios button").nth(1).click();
  assert.equal((await state()).config.name, "Black ice");
  assert.notEqual(
    parse(
      await page.evaluate(() =>
        localStorage.getItem(localStorage.getItem("ore-hours.head")),
      ),
    ).id,
    exported.id,
  );
  await click("settings");
  await page.locator("#upload").setInputFiles({
    name: "save.json",
    mimeType: "application/json",
    buffer: save,
  });
  await page.waitForFunction(() => !document.querySelector("dialog").open);
  assert.deepEqual(await state(), closed);
  const restored = parse(
    await page.evaluate(() =>
      localStorage.getItem(localStorage.getItem("ore-hours.head")),
    ),
  );
  assert.equal(restored.parent, exported.hash);
  assert.equal(restored.id, exported.id);
  await click("feed");
  await click("pause");
  await page.locator("[data-page=office]").click();
  await page.screenshot({
    path: shots + "/" + prefix + "operations.png",
    fullPage: true,
  });
  await page.locator("[data-page=journal]").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: shots + "/" + prefix + "mobile.png",
    fullPage: true,
  });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.setViewportSize({ width: 1366, height: 900 });
  const late = play("heat").s;
  late.paused = true;
  await click("settings");
  await page.locator("#upload").setInputFiles({
    name: "late.json",
    mimeType: "application/json",
    buffer: Buffer.from(encodeSave(late, Date.now())),
  });
  await page.waitForFunction(() => !document.querySelector("dialog").open);
  await page.locator("#comparison summary").click();
  assert.ok((await page.locator("#options-list progress").count()) > 1);
  await page.locator("#comparison summary").click();
  await page.locator("[data-page=journal]").click();
  await page.locator("[data-act=prestige][data-arg=hands]").click();
  assert.equal((await state()).prestige, 1);
  assert.ok((await state()).badges.includes("Deep Bell"));
  await page.locator("[data-page=office]").click();
  await page.locator("[data-act=ship]").click();
  await click("speed");
  await click("speed");
  await page.waitForFunction(
    () => !document.querySelector("#dispatch").disabled,
  );
  await click("pause");
  await click("dispatch");
  assert.ok((await state()).shipped > 0);
  assert.deepEqual(errors, []);
  const before = await page.evaluate(() =>
    localStorage.getItem("ore-hours.head"),
  );
  const study = await checkStudy(context, path);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("ore-hours.head")),
    before,
  );
  let checkpoints = 0;
  if (name === "chromium") {
    const fresh = await browser.newContext({ offline: true });
    const trace = await browserTrace(fresh, path);
    checkpoints = verifyTrace(trace, demo());
    writeFileSync(shots + "/browser-trace.json", encode(trace));
    await fresh.close();
  }
  const result = {
    checkpoints,
    study,
    engine: name,
    network: name === "webkit" ? "blocked HTTP(S) routes" : "offline context",
    browser: browser.version(),
    offline: true,
    actions: [
      "keyboard crank",
      "sale",
      "motor",
      "speed",
      "pause",
      "closed feed",
      "reload",
      "export",
      "preset",
      "import",
      "duplicate import",
      "save lineage",
      "paused forecast",
      "motion",
      "operations",
      "journal",
      "mobile",
      "audio playback",
      "simulated gamepad",
      "D-pad navigation",
      "custom rule validation",
      "charter",
      "manual dispatch",
    ],
    errors,
    sound,
  };
  writeFileSync(
    shots + "/" + prefix + "browser.json",
    JSON.stringify(result, null, 2),
  );
  console.log(result);
} finally {
  await browser.close();
}
