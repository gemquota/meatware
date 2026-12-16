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

  assert.ok(Math.abs(reset.lavaDepthFraction - 0.05) < 1e-9, "initial lava pool must occupy exactly five percent of world height");
  assert.equal(reset.obsidianCount, 0, "reset must clear all obsidian formations");
  assert.equal(reset.waterDroplets, 0, "reset must clear all condensed water");

  // The first obsidian patch starts a fixed-rate lava rise; later patches must form at higher elevations.
  const firstCrust = await page.evaluate(() => window.MeatwarePrimordial.formObsidian(Number.NaN));
  assert.ok(firstCrust && firstCrust.points.length >= 8, "obsidian should form an irregular basin profile");
  assert.ok(Number.isFinite(firstCrust.x) && firstCrust.points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y)), "invalid formation coordinates must fall back to a finite basin profile");
  await page.waitForTimeout(1400);
  const risingLava = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(risingLava.lavaRise > 0.1, "lava should begin rising at a fixed rate after first obsidian forms");
  const secondCrust = await page.evaluate(() => window.MeatwarePrimordial.formObsidian(280));
  assert.ok(secondCrust.baseY < firstCrust.baseY, "later obsidian must form at a higher elevation as lava rises");

  const beforeCondensation = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  const condensed = await page.evaluate(() => ({ created: window.MeatwarePrimordial.condenseOne(), state: window.MeatwarePrimordial.snapshot() }));
  assert.equal(condensed.created, true, "grey detritus should act as a condensation nucleus");
  assert.equal(condensed.state.waterDroplets, beforeCondensation.waterDroplets + 1, "condensation should create a distinct water droplet");
  assert.equal(condensed.state.detritusDots, beforeCondensation.detritusDots - 1, "condensed detritus nucleus should become part of the droplet");

  // A droplet falling into the centre of an obsidian basin must settle instead of passing through it.
  const basinFloor = await page.evaluate(p => window.MeatwarePrimordial.crustYAt(p.points[5].x), secondCrust);
  assert.ok(Number.isFinite(basinFloor), `basin centre must have a collision surface; floor=${basinFloor}`);
  const waterFixture = await page.evaluate(p => window.MeatwarePrimordial.addWaterFixture({ x: p.points[5].x, y: p.points[5].y - 80, r: 2, mass: 8 }), secondCrust);
  assert.ok(Number.isFinite(waterFixture.waterStates[0].vx) && Number.isFinite(waterFixture.waterStates[0].vy), "fixture droplets must receive finite default velocities");
  await page.evaluate(() => window.MeatwarePrimordial.advance(7));
  const pooledWater = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(pooledWater.settledWater >= 1, `water should settle and accumulate in obsidian gullies; state=${JSON.stringify({water:pooledWater.waterStates,crusts:pooledWater.obsidianBaseLevels,lavaSurfaceY:pooledWater.lavaSurfaceY})}`);

  await page.locator("#reset").click();

  // The same seed must recreate the exact initial particle arrangement and a different seed must change it.
  await page.locator("#seed").fill("123456");
  await page.locator("#reset").click();
  const seededA = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(seededA.tick, 0);
  assert.equal(seededA.dots, 180);
  assert.equal(seededA.lava, 14);
  await page.locator("#reset").click();
  const seededB = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(seededB.stateHash, seededA.stateHash, "reset with the same seed must reproduce identical dot and lava states");
  await page.locator("#seed").fill("654321");
  await page.locator("#reset").click();
  const differentSeed = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.notEqual(differentSeed.stateHash, seededA.stateHash, "a different seed must produce a different initial state");
  const atmosphere = await page.evaluate(() => { const s = window.MeatwarePrimordial.snapshot(); return { wind: window.MeatwarePrimordial.windAt(s.width * 0.5, s.height * 0.5), lift: window.MeatwarePrimordial.thermalUpdraftAt(s.width * 0.5, s.lavaSurfaceY - 1) }; });
  assert.ok(Number.isFinite(atmosphere.wind) && Math.abs(atmosphere.wind) > 0, "deterministic atmospheric wind must affect detritus");
  assert.ok(Number.isFinite(atmosphere.lift) && atmosphere.lift > 0, "lava must generate an upward thermal plume");
  await page.locator("#seed").fill("123456");
  await page.locator("#reset").click();

  // Disable external forces so the isolated collision checks measure contact impulses only.
  await page.locator("#gravity").evaluate(el => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#attraction").evaluate(el => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });

  // Controlled two-body collision: total mass and linear momentum should be conserved;
  // the inelastic collision must not increase kinetic energy.
  const collisionBefore = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    dots: [{ x: 100, y: 100, r: 2, vx: 1, vy: 0 }, { x: 103.8, y: 100, r: 1, vx: 0, vy: 0 }],
    lava: []
  }));
  assert.equal(collisionBefore.dots, 2);
  assert.equal(collisionBefore.totalMass, 5);
  assert.equal(collisionBefore.momentumX, 4);
  assert.equal(collisionBefore.kineticEnergy, 2);
  await page.locator("#step").click();
  const collisionAfter = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(collisionAfter.dots, 2, "separating post-impact bodies must not merge");
  assert.ok(Math.abs(collisionAfter.totalMass - collisionBefore.totalMass) < 1e-9, "collision must conserve total dot mass");
  assert.ok(Math.abs(collisionAfter.momentumX - collisionBefore.momentumX) < 0.01, "isolated collision must conserve horizontal momentum within integration damping tolerance");
  assert.ok(collisionAfter.kineticEnergy < collisionBefore.kineticEnergy, "inelastic collision must dissipate, not create, kinetic energy");

  // A low-speed overlap should accrete into one body without losing mass or momentum.
  const mergeBefore = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    dots: [{ x: 100, y: 120, r: 2, vx: 0.2, vy: 0 }, { x: 102, y: 120, r: 2, vx: -0.2, vy: 0 }],
    lava: []
  }));
  await page.locator("#step").click();
  const mergeAfter = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(mergeAfter.dots, 1, "slow overlapping bodies should accrete");
  assert.ok(Math.abs(mergeAfter.totalMass - mergeBefore.totalMass) < 1e-9, "accretion must conserve total dot mass");
  assert.ok(Math.abs(mergeAfter.momentumX - mergeBefore.momentumX) < 0.01, "mass-weighted accretion must conserve horizontal momentum");

  await page.locator("#pause").click(); // Resume after controlled fixture steps.

  // Isolate vertical gravity from pair attraction and verify it accelerates dots downward.

  await page.locator("#attraction").evaluate(el => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#gravity").evaluate(el => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.waitForTimeout(300);
  const zeroGravity = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  await page.locator("#gravity").evaluate(el => { el.value = "3"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.waitForTimeout(350);
  const downwardGravity = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(downwardGravity.meanVy > zeroGravity.meanVy + 0.08, "positive gravity must accelerate dots downward");

  // Run a repeatable population sweep, resetting telemetry between each load point.
  const benchmark = [];
  let load500;
  for (const target of [180, 300, 500]) {
    await page.locator("#reset").click();
    await page.locator("#population").evaluate((el, value) => { el.value = String(value); el.dispatchEvent(new Event("input", { bubbles: true })); }, target);
    const immediate = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
    assert.equal(immediate.dots, target, "population control must immediately reach each benchmark target");
    await page.waitForTimeout(target === 180 ? 700 : 1000);
    const sample = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
    assert.ok(sample.dots >= target * 0.6 && sample.dots <= target, "population should remain bounded near the selected target during accretion");
    assert.ok(sample.physicsSamples > 0 && Number.isFinite(sample.physicsAvgMs) && Number.isFinite(sample.physicsMaxMs), "physics timing diagnostics must be populated");
    assert.ok(Number.isFinite(sample.totalMass) && Number.isFinite(sample.momentumX) && Number.isFinite(sample.momentumY), "mass and momentum diagnostics must be finite");
    assert.ok(sample.physicsAvgMs < 10, "average physics step should stay below 10ms on the CI reference runner");
    benchmark.push({ target, dots: sample.dots, fps: await page.locator("#fps").textContent(), physicsAvgMs: sample.physicsAvgMs, physicsMaxMs: sample.physicsMaxMs, droppedSteps: sample.droppedSteps });
    if (target === 500) load500 = sample;
  }
  assert.match((await page.locator("#physicsCost").textContent()).trim(), /^\d+\.\d+ \/ \d+\.\d+$/, "physics cost should be visible in the HUD");
  console.log("Population benchmark sweep", JSON.stringify(benchmark));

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
