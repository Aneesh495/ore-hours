import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { parse } from "../src/save.js";
const path = process.argv[2] || "dist/Ore-Hours.html";
const executablePath =
  process.env.CHROME ||
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find(existsSync);
const browser = await chromium.launch({ executablePath, headless: true });
const errors = [];
const shots = process.env.SHOTS || "dist";
mkdirSync(shots, { recursive: true });
try {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    offline: true,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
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
  await page.screenshot({ path: shots + "/first.png", fullPage: true });
  assert.equal(await text("dispatch"), "Ship now");
  await page.keyboard.press("Space");
  await page.waitForFunction(
    () => document.querySelector("#shift").textContent !== "00:00:00",
  );
  assert.equal((await state()).raw, 1);
  await page.keyboard.press("p");
  for (let i = 0; i < 5; i++) await page.keyboard.press("Space");
  await click("sell");
  assert.equal(await text("cash"), "$12.00");
  await click("buy-drill");
  await click("speed");
  await click("speed");
  await click("pause");
  await page.waitForFunction(
    () => document.querySelector("#rate").textContent !== "0 ingots shipped",
  );
  await click("pause");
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
  assert.deepEqual(parse(save.toString()).s, closed);
  await page.locator("#scenarios button").nth(1).click();
  assert.equal((await state()).config.name, "Black ice");
  await click("settings");
  await page
    .locator("#upload")
    .setInputFiles({
      name: "save.json",
      mimeType: "application/json",
      buffer: save,
    });
  await page.waitForFunction(() => !document.querySelector("dialog").open);
  assert.deepEqual(await state(), closed);
  await click("feed");
  await click("pause");
  await page.locator("[data-page=office]").click();
  await page.screenshot({ path: shots + "/operations.png", fullPage: true });
  await page.locator("[data-page=journal]").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: shots + "/mobile.png", fullPage: true });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  const result = {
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
      "motion",
      "operations",
      "journal",
      "mobile",
    ],
    errors,
  };
  writeFileSync(shots + "/browser.json", JSON.stringify(result, null, 2));
  console.log(result);
} finally {
  await browser.close();
}
