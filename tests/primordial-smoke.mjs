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

  const lavaBeforeManualEruption = moving.lava;
  await page.locator("#eruption").click();
  assert.ok((await page.evaluate(() => window.MeatwarePrimordial.snapshot().lava)) > lavaBeforeManualEruption, "manual eruption must add moving lava blobs");

  await page.locator("#pause").click();
  const pausedAt = await page.evaluate(() => window.MeatwarePrimordial.snapshot().tick);
  await page.waitForTimeout(350);
  const stillPaused = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(stillPaused.tick, pausedAt, "pause must freeze simulation ticks");
  assert.equal(stillPaused.running, false);
  await page.locator("#step").click();
  assert.equal(await page.evaluate(() => window.MeatwarePrimordial.snapshot().tick), pausedAt + 1, "single-step must advance exactly one tick");

  await page.locator("#speed").evaluate(el => { el.value = "3"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#gravity").evaluate(el => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#attraction").evaluate(el => { el.value = "2"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#population").evaluate(el => { el.value = "400"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#reset").click();
  const reset = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(reset.tick, 0);
  assert.equal(reset.dots, 180);
  assert.equal(reset.lava, 14);
  assert.equal(reset.running, true);
  assert.equal(reset.speed, 1, "reset must restore default simulation speed");
  assert.equal(reset.gravity, 1, "reset must restore default gravity");
  assert.equal(reset.attraction, 1, "reset must restore default attraction");
  assert.equal(reset.droppedSteps, 0, "reset must clear dropped-step telemetry");
  assert.equal(await page.locator("#population").inputValue(), "180", "reset must restore default population");
  assert.ok(reset.minX >= 0 && reset.minY >= 0, "reset particles must spawn fully inside the world");
  assert.ok(reset.maxX <= reset.width && reset.maxY <= reset.height, "reset particles must not exceed world bounds");

  // Isolate vertical gravity from pair attraction and verify it accelerates dots downward.
  await page.locator("#attraction").evaluate(el => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#gravity").evaluate(el => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.waitForTimeout(300);
  const zeroGravity = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  await page.locator("#gravity").evaluate(el => { el.value = "3"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.waitForTimeout(350);
  const downwardGravity = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(downwardGravity.meanVy > zeroGravity.meanVy + 0.08, "positive gravity must accelerate dots downward");

  // Exercise the upper supported population and collect real browser-side physics timings.
  await page.locator("#population").evaluate(el => { el.value = "500"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  const population500 = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(population500.dots, 500, "population control must immediately reach the 500-dot target");
  await page.waitForTimeout(1200);
  const load500 = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(load500.dots >= 300 && load500.dots <= 500, "population should remain bounded near the 500-dot target during accretion");
  assert.ok(load500.physicsSamples > 0 && Number.isFinite(load500.physicsAvgMs) && Number.isFinite(load500.physicsMaxMs), "physics timing diagnostics must be populated");
  assert.ok(Number.isFinite(load500.totalMass) && Number.isFinite(load500.momentumX) && Number.isFinite(load500.momentumY), "mass and momentum diagnostics must be finite");
  assert.ok(load500.physicsAvgMs < 10, "500-dot average physics step should stay below 10ms on the CI reference runner");
  assert.match((await page.locator("#physicsCost").textContent()).trim(), /^\d+\.\d+ \/ \d+\.\d+$/, "physics cost should be visible in the HUD");
  console.log("500-dot browser load sample", JSON.stringify({ fps: await page.locator("#fps").textContent(), physicsAvgMs: load500.physicsAvgMs, physicsMaxMs: load500.physicsMaxMs, droppedSteps: load500.droppedSteps, dots: load500.dots }));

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
  const highDprPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await highDprPage.goto(pathToFileURL(path.resolve("index.html")).href, { waitUntil: "load" });
  await highDprPage.waitForFunction(() => window.MeatwarePrimordial?.snapshot().tick > 5);
  const highDpr = await highDprPage.evaluate(() => ({ snapshot: window.MeatwarePrimordial.snapshot(), canvasWidth: document.querySelector("#world").width }));
  assert.equal(highDpr.snapshot.width, 390);
  assert.equal(highDpr.snapshot.height, 844);
  assert.equal(highDpr.canvasWidth, 585, "rendering DPR must be capped at 1.5 to limit mobile fill cost");
  assert.ok(highDpr.snapshot.minX >= 0 && highDpr.snapshot.maxX <= 390 && highDpr.snapshot.minY >= 0 && highDpr.snapshot.maxY <= 844);
  await highDprPage.close();

  assert.deepEqual(errors, [], "browser must not emit uncaught errors");
  console.log("Primordial browser smoke passed", JSON.stringify({ initial, moving, reset }));
} finally {
  await browser.close();
}
