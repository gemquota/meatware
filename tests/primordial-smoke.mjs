import { chromium } from "playwright";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve("index.html")).href, { waitUntil: "load" });
  await page.waitForFunction(() => window.MeatwarePrimordial?.snapshot().tick > 20);
  const initial = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(initial.running, true, "simulation must auto-start");
  assert.equal(initial.width, 390);
  assert.equal(initial.height, 844);
  assert.ok(initial.dots >= 150 && initial.dots <= 180, "seeded dot population should be present and may have begun accreting");
  assert.ok(initial.lava >= 14, "initial lava eruption should be present");
  assert.ok([initial.minX, initial.maxX, initial.minY, initial.maxY, initial.meanY].every(Number.isFinite));
  assert.ok(initial.minX >= -0.01 && initial.minY >= -0.01, "particles must remain inside the world");
  assert.ok(initial.maxX <= initial.width + 0.01 && initial.maxY <= initial.height + 0.01, "particles must remain inside the world");

  await page.waitForTimeout(500);
  const moving = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(moving.tick > initial.tick, "simulation ticks must advance");
  assert.ok(moving.dots > 0 && moving.lava > 0, "both materials must remain active");
  assert.ok(moving.minX >= 0 && moving.minY >= 0 && moving.maxX <= moving.width && moving.maxY <= moving.height, "moving particles must remain inside the world");

  await page.locator("#pause").click();
  const pausedAt = await page.evaluate(() => window.MeatwarePrimordial.snapshot().tick);
  await page.waitForTimeout(350);
  const stillPaused = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(stillPaused.tick, pausedAt, "pause must freeze simulation ticks");
  assert.equal(stillPaused.running, false);
  await page.locator("#step").click();
  assert.equal(await page.evaluate(() => window.MeatwarePrimordial.snapshot().tick), pausedAt + 1, "single-step must advance exactly one tick");

  await page.locator("#reset").click();
  const reset = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(reset.tick, 0);
  assert.equal(reset.dots, 180);
  assert.equal(reset.lava, 14);
  assert.equal(reset.running, true);
  assert.ok(reset.minX >= 0 && reset.minY >= 0, "reset particles must spawn fully inside the world");
  assert.ok(reset.maxX <= reset.width && reset.maxY <= reset.height, "reset particles must not exceed world bounds");

  await page.locator("#speed").evaluate(el => { el.value = "2"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  assert.equal((await page.evaluate(() => window.MeatwarePrimordial.snapshot())).speed, 2);
  await page.locator("#gravity").evaluate(el => { el.value = "0.5"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  assert.equal((await page.evaluate(() => window.MeatwarePrimordial.snapshot())).gravity, 0.5);
  await page.locator("#attraction").evaluate(el => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  assert.equal((await page.evaluate(() => window.MeatwarePrimordial.snapshot())).attraction, 0);
  await page.locator("#population").evaluate(el => { el.value = "220"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  assert.equal((await page.locator("#populationValue").textContent()).trim(), "220");

  await page.locator("#collapse").click();
  assert.ok(await page.locator("#drawer").evaluate(el => el.classList.contains("collapsed")), "drawer must minimise");
  await page.locator("#collapse").click();
  assert.ok(!(await page.locator("#drawer").evaluate(el => el.classList.contains("collapsed"))), "drawer must expand");

  const canvas = await page.locator("#world").boundingBox();
  assert.equal(Math.round(canvas.width), 390);
  assert.equal(Math.round(canvas.height), 844);
  assert.deepEqual(errors, [], "browser must not emit uncaught errors");
  console.log("Primordial browser smoke passed", JSON.stringify({ initial, moving, reset }));
} finally {
  await browser.close();
}
