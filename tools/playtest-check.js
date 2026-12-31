import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
export async function checkStudy(context, gamePath) {
  const page = await context.newPage();
  const url = pathToFileURL(
    gamePath.replace(/Ore-Hours\.html$/, "Ore-Hours-Playtest.html"),
  );
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  try {
    await page.goto(url.href);
    await page.locator("#begin").click();
    await page.locator("#crank").focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press("Space");
    await page.locator("#sell").click();
    await page.locator("#buy-drill").click();
    await page.locator("#speed").click();
    await page.locator("#speed").click();
    await page.waitForFunction(
      () => !document.querySelector("#rate").textContent.startsWith("0 "),
    );
    await page.locator("#finish-test").click();
    const wait = page.waitForEvent("download");
    await page.locator("#report").click();
    const receipt = JSON.parse(readFileSync(await (await wait).path(), "utf8"));
    assert.equal(receipt.version, 1);
    assert.ok(
      receipt.firstMotorMs >= 0 &&
        receipt.firstShipmentMs >= receipt.firstMotorMs,
    );
    assert.equal(receipt.ease, "Skip");
    assert.equal(receipt.errors, 0);
    assert.equal(receipt.actions, 10);
    assert.deepEqual(errors, []);
    assert.ok(!Object.hasOwn(receipt, "id") && !Object.hasOwn(receipt, "wall"));
    return {
      session: "automated",
      download: true,
      anonymous: true,
      isolated: true,
    };
  } finally {
    await page.close();
  }
}
