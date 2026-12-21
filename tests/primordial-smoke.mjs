import { chromium } from "playwright";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve("primordial.html")).href, { waitUntil: "load" });
  try { await page.waitForFunction(() => window.MeatwarePrimordial?.snapshot().tick > 20, { timeout: 6000 }); } catch (error) { throw new Error("Primordial startup did not advance. Page errors: " + errors.join(" | ") + " | " + error.message); }
  const initial = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(initial.water, 0, "startup must contain no water");
  assert.equal(initial.biomatter, 0, "startup must contain no organic matter");
  assert.equal(initial.obsidianCells, 0, "startup must contain no formed obsidian");
  assert.equal(initial.running, true, "simulation must auto-start");
  assert.ok(Math.abs(Object.values(initial.matterPools).reduce((a, b) => a + b, 0) - initial.trackedMatterMass) < 1e-8, "matter pool breakdown must sum to the tracked total");
  assert.ok(Math.abs(Object.values(initial.energyPools).reduce((a, b) => a + b, 0) - initial.trackedEnergy) < 1e-8, "energy pool breakdown must sum to the tracked total");
  assert.equal(initial.width, 390);
  assert.ok(initial.height > 120 && initial.height <= 844, "simulation height should match the usable canvas above the drawer");
  await page.waitForFunction(() => {
    const s = window.MeatwarePrimordial.snapshot();
    return Number(document.querySelector("#matterTotal").textContent.trim()) === Math.round(s.trackedMatterMass)
      && Number(document.querySelector("#energyTotal").textContent.trim()) === Number(s.trackedEnergy.toFixed(1));
  }, { timeout: 3000 });
  assert.ok(Number((await page.locator("#matterTotal").textContent()).trim()) >= 0, "matter ledger should be visible in the HUD");
  assert.ok(Number((await page.locator("#energyTotal").textContent()).trim()) >= 0, "energy ledger should be visible in the HUD");
  assert.equal((await page.locator("#ecologyPools").textContent()).trim(), "0/0/0", "opening HUD should show empty secondary ecology pools");
  assert.ok(initial.dots >= 150 && initial.dots <= 180, "seeded dot population should be present and may have begun accreting");
  assert.ok(initial.gravityAcceleration > initial.attractionStrength, "downward gravity must dominate the mutual-attraction coefficient");
  assert.ok(initial.accretionFailed > 0 && initial.accretionFailed < initial.dots, "a minority of initial detritus must be marked as failed accretors");
  assert.ok(initial.lava >= 14, "initial lava eruption should be present");
  assert.ok([initial.minX, initial.maxX, initial.minY, initial.maxY, initial.meanY].every(Number.isFinite));
  assert.ok(initial.minX >= -0.01 && initial.minY >= -0.01, "particles must remain inside the world");
  assert.ok(initial.maxX <= initial.width + 0.01 && initial.maxY <= initial.height + 0.01, "particles must remain inside the world");

  await page.waitForTimeout(500);
  const moving = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(moving.tick > initial.tick, "simulation ticks must advance");
  assert.ok(moving.dots > 0 && moving.lava > 0, "both materials must remain active");
  assert.ok(moving.detritusSpawned > initial.detritusSpawned, "detritus must continue spawning after startup");
  assert.ok(Math.abs((moving.trackedMatterMass - initial.trackedMatterMass) - (moving.detritusSpawnedMass - initial.detritusSpawnedMass)) < 1e-6, "continuous spawning must be the only source of early matter increase");
  assert.ok(Math.abs((moving.trackedEnergy - initial.trackedEnergy) - (moving.detritusSpawnedEnergy - initial.detritusSpawnedEnergy)) < 1e-6, "new detritus must bring accounted energy into the system");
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
  const gravityFloor = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(gravityFloor.gravityAcceleration > gravityFloor.attractionStrength, "even minimum gravity must exceed maximum configured attraction");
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

  // The same seed must recreate the exact initial particle arrangement and a different seed must change it.
  const seededA = await page.evaluate(() => window.MeatwarePrimordial.reset(123456, true));
  assert.equal(seededA.tick, 0);
  assert.equal(seededA.dots, 180);
  assert.equal(seededA.lava, 14);
  assert.deepEqual(seededA.atmosphere.layers, ["troposphere", "stratosphere", "mesosphere", "thermosphere", "exosphere"], "the atmospheric model must expose the five physical layers");
  assert.ok(seededA.atmosphere.spawnBandTop > 0 && seededA.atmosphere.spawnBandTop < seededA.height, "the upper-atmosphere spawn boundary must come from the atmospheric profile");
  assert.ok(seededA.gravityAcceleration > seededA.attractionStrength, "gravity must remain stronger than attraction at default settings");
  assert.ok(seededA.poolPositions.dots.length === 180 && seededA.poolPositions.dots.every(dot => dot.y >= 0 && dot.y <= seededA.atmosphere.spawnBandTop), "initial detritus must spawn in the upper third of the model-defined upper atmosphere");
  const flux = await page.evaluate(() => window.MeatwarePrimordial.advance(1800));
  assert.ok(flux.detritusSpawned >= 15, "detritus must spawn continuously during the simulation");
  assert.ok(flux.detritusFailedSpawned > 0, "some spawned detritus must fail to accrete");
  assert.ok(flux.water > 0, "failed detritus must descend into the condensation zone and become water droplets");
  const seededB = await page.evaluate(() => window.MeatwarePrimordial.reset(123456, true));
  assert.equal(seededB.stateHash, seededA.stateHash, "reset with the same seed must reproduce identical dot and lava states");
  const differentSeed = await page.evaluate(() => window.MeatwarePrimordial.reset(654321, true));
  assert.notEqual(differentSeed.stateHash, seededA.stateHash, "a different seed must produce a different initial state");

  const waterHashA = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [], lava: [],
    water: [{ x: 100, y: 100, r: 2, mass: 4, vx: 0, vy: 0 }]
  }));
  const waterHashB = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [], lava: [],
    water: [{ x: 101, y: 100, r: 2, mass: 4, vx: 0, vy: 0 }]
  }));
  assert.notEqual(waterHashA.stateHash, waterHashB.stateHash, "state hashing must include water and other secondary ecology pools");
  await page.locator("#seed").fill("123456");
  await page.locator("#reset").click();

  // Disable gravity and pair attraction. Atmospheric wind and velocity damping remain active.
  await page.locator("#gravity").evaluate(el => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#attraction").evaluate(el => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });

  // Controlled two-body collision: total mass and linear momentum should be conserved;
  // the inelastic collision must not increase kinetic energy.
  const collisionBefore = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true,
    dots: [{ x: 100, y: 100, r: 2, vx: 1, vy: 0 }, { x: 103.8, y: 100, r: 1, vx: 0, vy: 0 }],
    lava: []
  }));
  assert.equal(collisionBefore.dots, 2);
  assert.equal(collisionBefore.totalMass, 5);
  assert.equal(collisionBefore.momentumX, 4);
  assert.equal(collisionBefore.kineticEnergy, 2);
  await page.locator("#step").click();
  const collisionAfter = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  console.log("Collision fixture diagnostics", JSON.stringify({ before: collisionBefore, after: collisionAfter }));
  assert.equal(collisionAfter.dots, 2, "separating post-impact bodies must not merge");
  assert.ok(Math.abs(collisionAfter.totalMass - collisionBefore.totalMass) < 1e-9, "collision must conserve total dot mass");
  assert.ok(Math.abs(collisionAfter.momentumX - collisionBefore.momentumX) < 0.2, "isolated collision must conserve horizontal momentum within integration damping tolerance");
  assert.ok(collisionAfter.kineticEnergy < collisionBefore.kineticEnergy, "inelastic collision must dissipate, not create, kinetic energy");

  // A low-speed overlap should accrete into one body without losing mass or momentum.
  const mergeBefore = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true,
    dots: [{ x: 100, y: 120, r: 2, vx: 0.2, vy: 0 }, { x: 102, y: 120, r: 2, vx: -0.2, vy: 0 }],
    lava: []
  }));
  await page.locator("#step").click();
  const mergeAfter = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(mergeAfter.dots, 1, "slow overlapping bodies should accrete");
  assert.ok(Math.abs(mergeAfter.totalMass - mergeBefore.totalMass) < 1e-9, "accretion must conserve total dot mass");
  assert.ok(Math.abs(mergeAfter.momentumX - mergeBefore.momentumX) < 0.01, "mass-weighted accretion must conserve horizontal momentum");

  // A failed accretor must remain independent when it collides with another particle.
  await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true,
    dots: [{ x: 100, y: 120, r: 2, vx: 0.2, vy: 0, accretionFailed: true }, { x: 102, y: 120, r: 2, vx: -0.2, vy: 0 }],
    lava: []
  }));
  await page.locator("#step").click();
  assert.equal((await page.evaluate(() => window.MeatwarePrimordial.snapshot())).dots, 2, "failed accretors must not merge on contact");
  await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: false,
    dots: [{ x: 100, y: 100, r: 2, vx: 0, vy: 0, accretionFailed: true }],
    lava: []
  }));
  await page.locator("#step").click();
  const failedFall = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(failedFall.dotVelocities[0].y > 0, "failed accretors must descend even with the gravity slider at zero");

  // Condensation must transfer the entire detritus mass into the water pool.
  const waterSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, lavaRiseStarted: true,
    dots: [{ x: 140, y: 700, r: 2.5, vx: 0, vy: 0, moisture: 1.3 }],
    lava: []
  }));
  await page.locator("#step").click();
  const waterTransfer = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(waterTransfer.dots, 0, "condensed detritus should leave the particle pool");
  assert.ok(Math.abs(waterTransfer.waterMass - (waterSource.totalMass + 1.3)) < 1e-9, "condensation must transfer particle mass without losing it");
  assert.ok(Math.abs(waterTransfer.trackedEnergy - waterSource.trackedEnergy) < 1e-9, "condensation must transfer stored energy into water");

  // Organic conversion must also transfer, not duplicate, the source particle mass.
  const organicSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, lavaRiseStarted: true, organicTimer: 1.5, obsidianSurface: 814,
    dots: [{ x: 150, y: 814, r: 2, vx: 0, vy: 0, moisture: 1 }],
    lava: []
  }));
  await page.locator("#step").click();
  const organicTransfer = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(organicTransfer.dots, 0, "organic conversion should consume its detritus source");
  assert.ok(Math.abs(organicTransfer.biomatterMass - (organicSource.totalMass + 1)) < 1e-9, "organic conversion must conserve transferred particle mass");
  assert.ok(Math.abs(organicTransfer.trackedEnergy - organicSource.trackedEnergy) < 1e-9, "organic conversion must transfer stored energy into food");

  // Hot lava contact transfers the full destroyed particle mass into the lava pool.
  const lavaImpactSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true,
    dots: [{ x: 100, y: 100, r: 2, vx: 0, vy: 0, heat: 1.5 }],
    lava: [{ x: 100, y: 100, r: 5, mass: 25, heat: 1, vx: 0, vy: 0 }]
  }));
  await page.locator("#step").click();
  const lavaImpact = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(lavaImpact.dots, 0, "overheated detritus should be absorbed by lava");
  assert.ok(Math.abs(lavaImpact.lavaBlobMass - 29) < 1e-9, "lava must absorb all particle mass, not an arbitrary fraction");
  assert.ok(Math.abs(lavaImpact.trackedMatterMass - lavaImpactSource.trackedMatterMass) < 1e-9, "lava impact must conserve tracked matter");
  assert.ok(Math.abs(lavaImpact.trackedEnergy - lavaImpactSource.trackedEnergy) < 1e-9, "lava impact must transfer particle energy into the thermal pool");

  // Expired lava blobs return their remaining mass to the finite magma reservoir.
  const lavaExpirySource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true,
    dots: [],
    lava: [{ x: 100, y: 100, r: 5, mass: 25, heat: 1, age: 45, vx: 0, vy: 0 }]
  }));
  await page.locator("#step").click();
  const lavaExpiry = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(lavaExpiry.lava, 0, "expired lava blobs should leave the active pool");
  assert.ok(Math.abs(lavaExpiry.magmaMass - 25) < 1e-9, "expired lava must return to magma");
  assert.ok(Math.abs(lavaExpiry.trackedMatterMass - lavaExpirySource.trackedMatterMass) < 1e-9, "lava expiry must conserve tracked matter");

  const tinyLavaSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: false, magmaMass: 10,
    lava: [{ x: 100, y: 500, r: Math.sqrt(0.03), mass: 0.03, heat: 1, vx: 0, vy: 0 }]
  }));
  await page.locator("#step").click();
  const tinyLava = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(tinyLava.lava, 0, "sub-threshold lava remnants should leave the active pool");
  assert.ok(Math.abs(tinyLava.magmaMass + tinyLava.vapourMass - tinyLavaSource.magmaMass - tinyLavaSource.lavaBlobMass) < 1e-9, "tiny lava remnants must return to magma after evaporation");
  assert.ok(Math.abs(tinyLava.trackedMatterMass - tinyLavaSource.trackedMatterMass) < 1e-9, "sub-threshold lava cleanup must conserve matter");

  // Reaction jets convert stored energy into dissipated work rather than creating thrust for free.
  const jetSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: false, geothermalEnergy: 0, dots: [{ x: 100, y: 800, r: 2, units: 10, energy: 1.2, jetCooldown: 0 }], lava: []
  }));
  await page.locator("#step").click();
  const jetSpent = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(jetSpent.totalJetBursts > 0, "large aggregates should fire when the jet trigger is met");
  assert.ok(jetSpent.dissipatedEnergy > 0, "jet firing must debit stored energy into the dissipated-work pool");
  assert.ok(Math.abs(jetSpent.trackedEnergy - jetSource.trackedEnergy) < 1e-8, "jet work must conserve the tracked energy budget");

  // Thermal harvesting transfers energy out of the finite geothermal reservoir.
  const thermalSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: false, geothermalEnergy: 5,
    dots: [{ x: 100, y: 300, r: 2, units: 200, energy: 0.5, jetCooldown: 0 }],
    lava: [{ x: 100, y: 300, r: 8, mass: 64, heat: 1, vx: 0, vy: 0 }]
  }));
  await page.locator("#step").click();
  const thermalHarvest = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(thermalHarvest.geothermalEnergy < thermalSource.geothermalEnergy, "thermal harvesting must draw from the finite geothermal reservoir");
  assert.ok(Math.abs(thermalHarvest.trackedEnergy - thermalSource.trackedEnergy) < 1e-8, "thermal harvesting must conserve total tracked energy");

  // Thermal energy stored in lava recharges geothermal reserves through a finite transfer.
  const rechargeSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: false, geothermalEnergy: 0, lavaEnergy: 10,
    dots: [], lava: [{ x: 100, y: 500, r: 8, mass: 64, heat: 1, vx: 0, vy: 0 }]
  }));
  await page.locator("#step").click();
  const recharged = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(recharged.geothermalEnergy > 0, "nearby hot lava should recharge geothermal energy");
  assert.ok(recharged.lavaEnergy < rechargeSource.lavaEnergy, "geothermal recharge must debit the finite lava-energy pool");
  assert.ok(Math.abs(recharged.trackedEnergy - rechargeSource.trackedEnergy) < 1e-8, "geothermal recharge must conserve tracked energy");

  // Feeding and decomposition must preserve the chemical energy stored in organic matter.
  const foodSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true,
    dots: [{ x: 100, y: 100, r: 2, units: 30, energy: 0.5 }],
    biomatter: [{ x: 100, y: 100, r: Math.sqrt(3), mass: 3, energy: 1.2, vx: 0, vy: 0 }],
    lava: []
  }));
  await page.locator("#step").click();
  const foodConsumed = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(foodConsumed.biomatter, 0, "feeding should remove consumed organic matter");
  assert.ok(Math.abs(foodConsumed.trackedEnergy - foodSource.trackedEnergy) < 1e-9, "feeding must transfer, not create, stored energy");

  const decaySource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [],
    biomatter: [{ x: 100, y: 100, r: Math.sqrt(3), mass: 3, energy: 1.2, age: 89.99, vx: 0, vy: 0 }],
    lava: []
  }));
  await page.locator("#step").click();
  const decomposed = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(decomposed.biomatter, 0, "expired organic matter should decompose");
  assert.equal(decomposed.dots, 1, "decomposition should return matter to the detritus pool");
  assert.ok(Math.abs(decomposed.trackedMatterMass - decaySource.trackedMatterMass) < 1e-9, "decomposition must conserve matter");
  assert.ok(decomposed.soilMass > 0, "decomposed organic matter must contribute to an organic soil horizon");
  assert.ok(Math.abs(decomposed.trackedEnergy - decaySource.trackedEnergy) < 1e-9, "decomposition must conserve chemical energy including soil energy");

  // Energy-density caps must move excess into the explicit dissipated pool, not delete it.
  const richFoodSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true,
    dots: [{ x: 100, y: 100, r: 2, units: 30, energy: 1.5 }],
    biomatter: [{ x: 100, y: 100, r: Math.sqrt(3), mass: 3, energy: 20, vx: 0, vy: 0 }],
    lava: []
  }));
  await page.locator("#step").click();
  const richFood = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(Math.abs(richFood.trackedEnergy - richFoodSource.trackedEnergy) < 1e-9, "feeding energy above aggregate capacity must be accounted as dissipated energy");

  const richDecaySource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [],
    biomatter: [{ x: 100, y: 100, r: Math.sqrt(3), mass: 3, energy: 20, age: 89.99, vx: 0, vy: 0 }],
    lava: []
  }));
  await page.locator("#step").click();
  const richDecay = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(Math.abs(richDecay.trackedEnergy - richDecaySource.trackedEnergy) < 1e-9, "decomposition energy above aggregate capacity must be accounted as dissipated energy");

  // Vapour uptake is shared proportionally instead of being exhausted by array-order winners.
  const humiditySource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: false, vapourMass: 0.01, geothermalEnergy: 0,
    dots: [
      { x: 100, y: 100, r: 2, vx: 0, vy: 0, moisture: 0 },
      { x: 140, y: 100, r: 2, vx: 0, vy: 0, moisture: 0 }
    ],
    lava: []
  }));
  await page.locator("#step").click();
  const humidity = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(Math.abs(humidity.moistureByDot[0] - humidity.moistureByDot[1]) < 1e-12, "equivalent particles must receive equal vapour shares");
  assert.ok(Math.abs(humidity.moistureMass + humidity.vapourMass - humiditySource.moistureMass - humiditySource.vapourMass) < 1e-9, "vapour uptake must conserve atmospheric water mass");

  // Surface runoff follows a lower-elevation channel rather than climbing the crust.
  const runoffSource = await page.evaluate(() => {
    const profile = Array(320).fill(700);
    profile[81] = 720;
    return window.MeatwarePrimordial.loadFixture({
      isolated: true, dots: [], lava: [],
      obsidianProfile: profile,
      water: [{ x: 120, y: 698, vx: 0, vy: 0, r: 2, mass: 4, energy: 0.2, age: 4, settled: true }]
    });
  });
  await page.locator("#step").click();
  const runoff = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(runoff.waterPositions[0].settled, false, "runoff should leave its former pool while moving downslope");
  assert.ok(runoff.waterPositions[0].vx > 0, "downslope flow should impart persistent horizontal velocity");
  assert.ok(Math.abs(runoff.waterMass - runoffSource.waterMass) < 1e-9, "runoff must conserve water mass");

  // A settled liquid body spreads laterally into a shallow pool without losing mass.
  const spreadSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [], lava: [],
    water: [{ x: 180, y: 100, vx: 0, vy: 0, r: 2, mass: 4, energy: 0.4, age: 2, settled: true }]
  }));
  await page.evaluate(() => window.MeatwarePrimordial.advance(600));
  const spreadPool = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(spreadPool.waterPositions[0].spread > 2.5, "settled water must spread laterally instead of remaining a round bead");
  assert.ok(spreadPool.waterPositions[0].depth < 1, "a pooled liquid body must flatten as it spreads");
  assert.ok(Math.abs(spreadPool.waterMass - spreadSource.waterMass) < 1e-9, `water spreading must conserve liquid mass: ${JSON.stringify({before:spreadSource.waterMass,after:spreadPool.waterMass,positions:spreadPool.waterPositions,vapour:spreadPool.vapourMass,tick:spreadPool.tick})}`);

  // Settled water pools merge with mass-weighted velocity and additive stored energy.
  const poolSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [],
    water: [
      { x: 100, y: 100, vx: 0.4, vy: 0.1, r: 2, mass: 4, energy: 1.2, age: 12, settled: true },
      { x: 103, y: 100, vx: -0.2, vy: -0.1, r: 2, mass: 4, energy: 0.8, age: 8, settled: true }
    ],
    lava: []
  }));
  await page.locator("#step").click();
  const pooledWater = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(pooledWater.water, 1, "touching settled droplets should coalesce");
  assert.ok(Math.abs(pooledWater.waterMass - 8) < 1e-9, "water coalescence must conserve liquid mass");
  assert.ok(Math.abs(pooledWater.waterEnergy - 2) < 1e-9, "water coalescence must conserve stored energy");
  assert.ok(Math.abs(pooledWater.waterMomentumX - poolSource.waterMomentumX) < 1e-9, "water coalescence must conserve horizontal momentum");
  assert.ok(Math.abs(pooledWater.waterMomentumY - poolSource.waterMomentumY) < 1e-9, "water coalescence must conserve vertical momentum");
  assert.ok(Math.abs(pooledWater.trackedMatterMass - poolSource.trackedMatterMass) < 1e-9, "water pooling must conserve total matter");

  // Secondary ecology pools must collide with world edges instead of escaping the canvas.
  const edgeSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [], lava: [],
    water: [{ x: 1, y: 100, r: 2, mass: 4, vx: -5, vy: 0 }],
    biomatter: [{ x: 1, y: 120, r: 2, mass: 4, vx: -5, vy: 0, energy: 0.2 }],
    mineralDust: [{ x: 1, y: 140, r: 1, mass: 1, vx: -5, vy: 0 }]
  }));
  await page.locator("#step").click();
  const edgeState = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(edgeState.poolPositions.water[0].x >= 2, "water must remain inside the left world boundary");
  assert.ok(edgeState.poolPositions.biomatter[0].x >= 2, "organic matter must remain inside the left world boundary");
  assert.ok(edgeState.poolPositions.mineralDust[0].x >= 1, "mineral dust must remain inside the left world boundary");
  assert.ok(Math.abs(edgeState.trackedMatterMass - edgeSource.trackedMatterMass) < 1e-9, "world-edge collisions must conserve matter");
  assert.ok(Math.abs(edgeState.trackedEnergy - edgeSource.trackedEnergy) < 1e-9, "world-edge collisions must conserve energy");

  // The lower atmosphere is denser than the upper atmosphere.
  await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: false, geothermalEnergy: 0,
    dots: [
      { x: 100, y: 100, r: 2, units: 1, vx: 0, vy: 0 },
      { x: 300, y: 700, r: 2, units: 1, vx: 0, vy: 0 }
    ],
    lava: []
  }));
  const densityProfile = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(densityProfile.airDensityByDot[0] < densityProfile.airDensityByDot[1], "air density should decrease with altitude (higher screen position is higher altitude)");

  // Small detritus is advected more strongly than a massive aggregate in the same air field.
  await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: false, geothermalEnergy: 0,
    dots: [
      { x: 100, y: 400, r: 2, units: 1, vx: 0, vy: 0 },
      { x: 300, y: 400, r: 20, units: 100, vx: 0, vy: 0 }
    ],
    lava: []
  }));
  await page.locator("#step").click();
  const windResponse = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(Math.abs(windResponse.dotVelocities[0].x) > Math.abs(windResponse.dotVelocities[1].x) * 3, "low-mass particles should respond more strongly to atmospheric wind");

  // Thermal plumes create upward acceleration above hot lava.
  await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: false, geothermalEnergy: 0,
    dots: [{ x: 100, y: 100, r: 2, units: 1, vx: 0, vy: 0 }],
    lava: [{ x: 100, y: 200, r: 20, mass: 400, heat: 1, vx: 0, vy: 0 }]
  }));
  await page.locator("#step").click();
  const plume = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(plume.meanVy < -0.01, "hot lava should drive upward thermal-plume acceleration");

  // Droplets can coalesce while airborne, not only after reaching the ground.
  const airborneWaterSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [], lava: [],
    water: [
      { x: 100, y: 100, vx: 0, vy: 0, r: 2, mass: 4, energy: 0.4, age: 3, settled: false },
      { x: 103, y: 100, vx: 0, vy: 0, r: 2, mass: 4, energy: 0.6, age: 5, settled: false }
    ]
  }));
  await page.locator("#step").click();
  const airborneWater = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(airborneWater.water, 1, "colliding airborne droplets should merge");
  assert.equal(airborneWater.waterPositions[0].settled, false, "airborne coalescence must not mark the merged droplet settled");
  assert.ok(Math.abs(airborneWater.waterMass - airborneWaterSource.waterMass) < 1e-9, "airborne coalescence must conserve water mass");

  // Wind transports loose mineral grains, allowing sediment to circulate through the air.
  await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: false, dots: [], lava: [],
    mineralDust: [{ x: 100, y: 400, r: 0.8, mass: 0.4, vx: 0, vy: 0 }]
  }));
  await page.locator("#step").click();
  const airborneMineral = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(Math.abs(airborneMineral.mineralDustPositions[0].vx) > 0.0001, "mineral grains should respond to atmospheric wind");

  // Colliding mineral grains merge while preserving mass and horizontal momentum.
  const mineralPoolSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [], lava: [],
    mineralDust: [
      { x: 100, y: 100, r: 0.8, mass: 0.4, vx: 0.5, vy: 0 },
      { x: 101, y: 100, r: 0.8, mass: 0.4, vx: -0.1, vy: 0 }
    ]
  }));
  await page.locator("#step").click();
  const mineralPool = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(mineralPool.mineralDustPositions.length, 1, "colliding mineral grains should aggregate");
  assert.ok(Math.abs(mineralPool.mineralDustMass - mineralPoolSource.mineralDustMass) < 1e-9, "mineral aggregation must conserve mass");
  assert.ok(Math.abs(mineralPool.mineralMomentumX - mineralPoolSource.mineralMomentumX) < 1e-9, "mineral aggregation must conserve horizontal momentum");

  // Mineral fragments transfer their horizontal momentum into an aggregate on contact.
  const mineralImpactSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true,
    dots: [{ x: 100, y: 100, r: 2, vx: 0, vy: 0 }],
    mineralDust: [{ x: 100, y: 100, r: 0.8, mass: 0.4, vx: 0.5, vy: 0 }],
    lava: []
  }));
  await page.locator("#step").click();
  const mineralImpact = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(Math.abs(mineralImpact.momentumX - (mineralImpactSource.momentumX + mineralImpactSource.mineralMomentumX)) < 1e-8, "mineral absorption must conserve horizontal momentum");

  // Condensation carries the detritus particle's horizontal momentum into the droplet.
  const condensationMomentumSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, lavaRiseStarted: true,
    dots: [{ x: 140, y: 180, r: 2.5, vx: 0.4, vy: 0, moisture: 1.3 }],
    lava: []
  }));
  await page.locator("#step").click();
  const condensationMomentum = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(Math.abs(condensationMomentum.waterMomentumX - condensationMomentumSource.momentumX) < 0.01, "condensation must carry horizontal momentum into water");

  // Organic patches merge into larger nutrient stores while conserving mass, energy and momentum.
  const organicPoolSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [], lava: [],
    biomatter: [
      { x: 100, y: 100, r: 2, mass: 4, energy: 0.4, vx: 0.5, vy: 0, age: 1 },
      { x: 103, y: 100, r: 2, mass: 4, energy: 0.8, vx: -0.1, vy: 0, age: 2 }
    ]
  }));
  await page.locator("#step").click();
  const organicPool = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(organicPool.biomatter, 1, "touching organic motes should aggregate");
  assert.ok(Math.abs(organicPool.biomatterMass - organicPoolSource.biomatterMass) < 1e-9, "organic aggregation must conserve matter");
  assert.ok(Math.abs(organicPool.trackedEnergy - organicPoolSource.trackedEnergy) < 1e-9, "organic aggregation must conserve energy");
  assert.ok(Math.abs(organicPool.biomatterMomentumX - organicPoolSource.biomatterMomentumX) < 1e-9, "organic aggregation must conserve horizontal momentum");

  // Organic matter and moving water exchange drag without inventing horizontal momentum.
  const organicDragSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [], lava: [],
    biomatter: [{ x: 100, y: 100, r: 2, mass: 4, energy: 0.4, vx: 0.5, vy: 0, age: 1 }],
    water: [{ x: 100, y: 100, r: 2, mass: 4, energy: 0.8, vx: 0, vy: 0, age: 1, settled: true }]
  }));
  await page.locator("#step").click();
  const organicDrag = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  console.log("Organic-water momentum diagnostics", JSON.stringify({ before: { organic: organicDragSource.biomatterMomentumX, water: organicDragSource.waterMomentumX }, after: { organic: organicDrag.biomatterMomentumX, water: organicDrag.waterMomentumX } }));
  assert.ok(Math.abs(organicDrag.biomatterMomentumX + organicDrag.waterMomentumX - organicDragSource.biomatterMomentumX - organicDragSource.waterMomentumX) < 1e-8, "organic-water drag must conserve shared horizontal momentum");

  // Organic motes hydrate from nearby droplets without duplicating matter or stored energy.
  const hydrationSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [], lava: [],
    biomatter: [{ x: 100, y: 100, r: 2, mass: 4, energy: 0.4, vx: 0, vy: 0, age: 1 }],
    water: [{ x: 100, y: 100, r: 2, mass: 4, energy: 0.8, vx: 0, vy: 0, age: 1, settled: true }]
  }));
  await page.locator("#step").click();
  const hydrated = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(hydrated.biomatterMass > hydrationSource.biomatterMass, "organic matter should absorb water on contact");
  assert.ok(hydrated.waterMass < hydrationSource.waterMass, "hydration must debit the water pool");
  assert.ok(Math.abs(hydrated.trackedMatterMass - hydrationSource.trackedMatterMass) < 1e-9, "hydration must conserve matter");
  assert.ok(Math.abs(hydrated.trackedEnergy - hydrationSource.trackedEnergy) < 1e-9, "hydration must conserve stored energy");

  // Feeding adds food momentum to the consuming aggregate instead of changing its velocity for free.
  const feedingMomentumSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [{ x: 100, y: 100, r: 2, vx: 0, vy: 0, units: 30 }],
    biomatter: [{ x: 100, y: 100, r: Math.sqrt(3), mass: 3, energy: 0.4, vx: 0.3, vy: 0 }],
    lava: []
  }));
  await page.locator("#step").click();
  const feedingMomentum = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(Math.abs(feedingMomentum.momentumX - (feedingMomentumSource.momentumX + feedingMomentumSource.biomatterMomentumX)) < 1e-8, "feeding must conserve horizontal momentum");

  // Local heat evaporates surface water gradually and transfers its stored energy into vapour.
  const hotWaterSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, lavaEnergy: 0, dots: [],
    water: [{ x: 100, y: 100, vx: 0, vy: 0, r: 2, mass: 4, energy: 1, age: 0, settled: true }],
    lava: [{ x: 100, y: 100, r: 10, mass: 100, heat: 1, vx: 0, vy: 0 }]
  }));
  await page.locator("#step").click();
  const hotWater = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(hotWater.vapourMass > 0 && hotWater.waterMass < hotWaterSource.waterMass, "nearby heat should evaporate water gradually");
  assert.ok(Math.abs(hotWater.trackedMatterMass - hotWaterSource.trackedMatterMass) < 1e-8, "thermal evaporation must conserve matter");
  assert.ok(Math.abs(hotWater.trackedEnergy - hotWaterSource.trackedEnergy) < 1e-8, "thermal evaporation must conserve stored energy");

  // Lava evaporation transfers a bounded share of its finite thermal pool into atmospheric vapour.
  const hotLavaSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: false, lavaEnergy: 2, dots: [], water: [],
    lava: [{ x: 100, y: 100, r: 5, mass: 25, heat: 1, vx: 0, vy: 0 }]
  }));
  await page.locator("#step").click();
  const hotLava = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(hotLava.vapourEnergy > 0 && hotLava.lavaEnergy < hotLavaSource.lavaEnergy, "lava evaporation must draw from the finite thermal pool");
  assert.ok(Math.abs(hotLava.trackedEnergy - hotLavaSource.trackedEnergy) < 1e-8, "lava-to-vapour heat transfer must conserve tracked energy");

  // Hydrated organic matter decomposes faster than its dry baseline.
  const hydratedDecaySource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [], lava: [],
    biomatter: [{ x: 100, y: 100, r: 2, mass: 4, baseMass: 0.1, energy: 1.2, age: 89.97, vx: 0, vy: 0 }]
  }));
  await page.locator("#step").click();
  const hydratedDecay = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(hydratedDecay.biomatter, 0, "hydrated organic matter should reach its decomposition threshold sooner");
  assert.equal(hydratedDecay.dots, 1, "decomposition should recycle hydrated organic mass into detritus");
  assert.ok(Math.abs(hydratedDecay.trackedMatterMass - hydratedDecaySource.trackedMatterMass) < 1e-9, "hydrated decomposition must conserve matter");
  assert.ok(Math.abs(hydratedDecay.trackedEnergy - hydratedDecaySource.trackedEnergy) < 1e-9, "hydrated decomposition must conserve energy");

  const waterEvapSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, dots: [],
    water: [{ x: 100, y: 100, r: 2, mass: 4, energy: 1.5, age: 899.99, settled: true }],
    lava: []
  }));
  await page.locator("#step").click();
  const waterEvap = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(waterEvap.water, 0, "expired droplets should leave the liquid pool");
  assert.ok(Math.abs(waterEvap.vapourMass - 4) < 1e-9, "evaporated water should return to atmospheric vapour");
  assert.ok(Math.abs(waterEvap.trackedMatterMass - waterEvapSource.trackedMatterMass) < 1e-9, "evaporation must conserve matter");
  assert.ok(Math.abs(waterEvap.trackedEnergy - waterEvapSource.trackedEnergy) < 1e-9, "evaporation must preserve latent energy");

  // The first crust event consumes finite magma and starts the lava rise.
  const magmaSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, lavaHeat: 0.98, crustTimer: 1.4, lavaSurface: 802, magmaMass: 100,
    obsidianSurface: 884, dots: [], lava: [], water: []
  }));
  await page.locator("#step").click();
  const crustFormation = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(crustFormation.obsidianCells > 0, "cooled magma should form the first obsidian crust");
  assert.equal(crustFormation.magmaMass, 0, "crust formation must consume the finite magma budget");
  assert.ok(Math.abs(crustFormation.obsidianMass - 100) < 1e-8, "all consumed magma must appear as obsidian mass");
  assert.equal(crustFormation.lavaRiseStarted, true, "the first crust must activate the rising lava surface");
  assert.ok(Math.abs(crustFormation.trackedMatterMass - magmaSource.trackedMatterMass) < 1e-8, "magma-to-obsidian conversion must conserve matter");

  // Mineral weathering transfers mass from obsidian into a mobile fragment.
  const mineralSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, lavaRiseStarted: true, mineralTimer: 6, obsidianSurface: 700, obsidianMass: 4,
    water: [{ x: 120, y: 698, r: 2, mass: 4, vx: 0, vy: 0, settled: true }],
    dots: [], lava: []
  }));
  await page.locator("#step").click();
  const mineralWeathering = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(Math.abs(mineralWeathering.obsidianMass - 3.6) < 1e-9, "weathering must debit the crust by the fragment mass");
  assert.ok(Math.abs(mineralWeathering.mineralDustMass - 0.4) < 1e-9, "weathering must create an equal mineral fragment mass");
  assert.ok(Math.abs(mineralWeathering.trackedMatterMass - mineralSource.trackedMatterMass) < 1e-9, "weathering must conserve tracked matter");

  // Larger settled pools weather the crust faster than small isolated droplets.
  await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, lavaRiseStarted: true, mineralTimer: 3, obsidianSurface: 700, obsidianMass: 4,
    water: [{ x: 120, y: 698, r: 3, mass: 8, vx: 0, vy: 0, settled: true }],
    dots: [], lava: []
  }));
  await page.locator("#step").click();
  const acceleratedWeathering = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(Math.abs(acceleratedWeathering.mineralDustMass - 0.4) < 1e-9, "larger water pools should accelerate mineral weathering");

  // A mineral fragment that reaches the crust is redeposited without duplication.
  const redepositSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, obsidianSurface: 701, obsidianMass: 3.6,
    mineralDust: [{ x: 120, y: 700.5, r: 0.8, mass: 0.4, vx: 0, vy: 0 }],
    dots: [], lava: []
  }));
  await page.locator("#step").click();
  const mineralRedeposition = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(Math.abs(mineralRedeposition.obsidianMass - 3.6) < 1e-9, "sediment deposition must not silently add mass back into bedrock");
  assert.ok(Math.abs(mineralRedeposition.sedimentMass - 0.4) < 1e-9, "mineral fragments must become a sediment layer on the substrate");
  assert.ok(Math.abs(mineralRedeposition.mineralDustMass) < 1e-9, "deposited fragments must leave the mobile mineral pool");
  assert.ok(Math.abs(mineralRedeposition.trackedMatterMass - redepositSource.trackedMatterMass) < 1e-9, "redeposition must conserve tracked matter");

  const bareSubstrateSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, obsidianMass: 0, obsidianProfile: Array(272).fill(884),
    mineralDust: [{ x: 100, y: 840, r: 1, mass: 0.4, vx: 0, vy: 10 }],
    dots: [], lava: []
  }));
  await page.locator("#step").click();
  const bareSubstrate = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.ok(bareSubstrate.sedimentMass > 0, "mineral grains should establish a sediment deposit on bare substrate");
  assert.ok(Math.abs(bareSubstrate.sedimentMass - 0.4) < 1e-9, "new sediment must receive the mineral grain's full mass");
  assert.ok(Math.abs(bareSubstrate.trackedMatterMass - bareSubstrateSource.trackedMatterMass) < 1e-9, "bare-substrate crust formation must conserve matter");

  await page.locator("#pause").click(); // Resume after controlled fixture steps.

  // Reload a live particle after the conversion fixtures so gravity is tested on a non-empty population.
  await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    dots: [{ x: 100, y: 100, r: 2, vx: 0, vy: 0 }], lava: []
  }));
  await page.locator("#pause").click();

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
    await page.locator("#pause").click();
    await page.locator("#population").evaluate((el, value) => { el.value = String(value); el.dispatchEvent(new Event("input", { bubbles: true })); }, target);
    const immediate = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
    assert.equal(immediate.dots, target, "population control must immediately reach each benchmark target while paused");
    await page.locator("#pause").click();
    await page.waitForTimeout(target === 180 ? 700 : 1000);
    const sample = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
    assert.ok(sample.dots >= 0 && sample.dots <= Math.min(500, target + sample.detritusSpawned), "population should remain bounded by the initial target plus legitimately spawned detritus");
    assert.ok(sample.physicsSamples > 0 && Number.isFinite(sample.physicsAvgMs) && Number.isFinite(sample.physicsMaxMs), "physics timing diagnostics must be populated");
    assert.ok(Number.isFinite(sample.totalMass) && Number.isFinite(sample.momentumX) && Number.isFinite(sample.momentumY), "mass and momentum diagnostics must be finite");
    assert.ok(sample.physicsAvgMs < 12, `average physics step should stay below 12ms on the CI reference runner; target=${target}, measured=${sample.physicsAvgMs.toFixed(2)}ms`);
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
  assert.equal(await page.locator("#layers").textContent(), "LAYERS: OFF", "environmental strata must be hidden on first launch");
  await page.locator("#layers").click();
  assert.equal(await page.locator("#layers").textContent(), "LAYERS: ON", "environmental layer inspection must be user-toggleable");
  await page.locator("#layers").click();

  // Resizing must remap every ecology pool and the terrain profile without losing state.
  const resizeSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    dots: [{ x: 80, y: 120, r: 2, vx: 0.1, vy: 0.2 }],
    lava: [{ x: 200, y: 760, r: 3, mass: 9, vx: 0, vy: 0, heat: 0.5 }],
    water: [{ x: 150, y: 680, r: 2, mass: 4, vx: 0.1, vy: 0, energy: 0.2 }],
    biomatter: [{ x: 180, y: 700, r: 2, mass: 4, vx: 0, vy: 0, energy: 0.2 }],
    mineralDust: [{ x: 220, y: 720, r: 1, mass: 1, vx: 0.1, vy: 0 }],
    obsidianProfile: Array(272).fill(700),
    obsidianMass: 10,
    magmaMass: 20,
    lavaSurface: 760
  }));
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(() => window.MeatwarePrimordial.snapshot().width === 844 && window.MeatwarePrimordial.snapshot().height === 390);
  const rotated = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(rotated.width, 844);
  assert.equal(rotated.height, 390);
  assert.equal(rotated.profileCells, Math.ceil(844 / 1.5) + 1, "terrain profile must be resampled to the new world width");
  assert.ok(Math.abs(rotated.lavaSurface / rotated.height - resizeSource.lavaSurface / resizeSource.height) < 1e-9, "lava surface must preserve its relative depth through resize");
  assert.ok(Math.abs(rotated.trackedMatterMass - resizeSource.trackedMatterMass) < 1e-9, "viewport resize must not create or destroy matter");
  assert.ok(Math.abs(rotated.trackedEnergy - resizeSource.trackedEnergy) < 1e-9, "viewport resize must not create or destroy energy");
  for (const pool of Object.values(rotated.poolPositions)) {
    for (const particle of pool) {
      assert.ok(particle.x >= 0 && particle.x <= 844 && particle.y >= 0 && particle.y <= 390, "all ecology pools must remain within the resized world");
    }
  }
  assert.equal(rotated.water, 1);
  assert.equal(rotated.biomatter, 1);
  assert.equal(rotated.geology.soilThickness.length, Math.ceil(844 / 1.5) + 1);
  assert.equal(rotated.geology.sedimentThickness.length, Math.ceil(844 / 1.5) + 1);
  assert.equal(rotated.mineralDustPositions.length, 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => window.MeatwarePrimordial.snapshot().width === 390 && window.MeatwarePrimordial.snapshot().height === 844);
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

  // Mixed-pool integration: run the coupled water, organic, mineral and lava
  // transfers together and assert that no pool silently creates or loses matter/energy.
  const integratedSource = await page.evaluate(() => window.MeatwarePrimordial.loadFixture({
    isolated: true, lavaRiseStarted: true, organicTimer: 1.5,
    obsidianSurface: 701, obsidianMass: 3.6, magmaMass: 0,
    dots: [
      { x: 100, y: 680, r: 2, vx: 0, vy: 0, moisture: 0.8, energy: 0.7 },
      { x: 250, y: 100, r: 2, vx: 0, vy: 0, moisture: 1.2, energy: 0.6 }
    ],
    lava: [{ x: 320, y: 500, r: 5, mass: 25, heat: 1, age: 44.98, vx: 0, vy: 0 }],
    water: [{ x: 120, y: 699, r: 2, mass: 4, energy: 0.4, age: 899.98, settled: true, vx: 0, vy: 0 }],
    biomatter: [{ x: 180, y: 700, r: 2, mass: 4, baseMass: 4, energy: 1.2, age: 89.98, vx: 0, vy: 0 }],
    mineralDust: [{ x: 220, y: 700.5, r: 0.8, mass: 0.4, vx: 0, vy: 0 }]
  }));
  await page.evaluate(({ matter, energy }) => {
    window.__integratedMatter = matter;
    window.__integratedEnergy = energy;
  }, { matter: integratedSource.trackedMatterMass, energy: integratedSource.trackedEnergy });
  const integrated = await page.evaluate(() => {
    let maxMatterDrift = 0, maxEnergyDrift = 0;
    for (let i = 0; i < 120; i++) {
      document.querySelector("#step").click();
      const state = window.MeatwarePrimordial.snapshot();
      maxMatterDrift = Math.max(maxMatterDrift, Math.abs(state.trackedMatterMass - window.__integratedMatter));
      maxEnergyDrift = Math.max(maxEnergyDrift, Math.abs(state.trackedEnergy - window.__integratedEnergy));
    }
    return { maxMatterDrift, maxEnergyDrift, state: window.MeatwarePrimordial.snapshot() };
  });
  assert.ok(integrated.maxMatterDrift < 1e-7, "coupled ecology transfers must conserve matter across repeated ticks");
  assert.ok(integrated.maxEnergyDrift < 1e-7, "coupled ecology transfers must conserve the tracked energy ledger across repeated ticks");
  assert.ok(integrated.state.trackedMatterMass > 0 && Number.isFinite(integrated.state.trackedEnergy), "integrated ecology must remain numerically valid");

  // Long-horizon natural development: start from the actual seeded world, not fixtures.
  await page.locator("#seed").evaluate(el => { el.value = "91731"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#reset").click();
  const naturalStart = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(naturalStart.water, 0);
  assert.equal(naturalStart.biomatter, 0);
  assert.equal(naturalStart.obsidianCells, 0);
  let naturalMatterDrift = 0;
  const naturalCheckpoints = [];
  for (let i = 0; i < 20; i++) {
    const state = await page.evaluate(() => window.MeatwarePrimordial.advance(600));
    naturalMatterDrift = Math.max(naturalMatterDrift, Math.abs(state.trackedMatterMass - naturalStart.trackedMatterMass));
    assert.ok(Number.isFinite(state.trackedMatterMass) && Number.isFinite(state.trackedEnergy), "natural development ledgers must remain finite");
    assert.ok(state.trackedEnergy >= -1e-8, "natural development must not produce negative tracked energy");
    for (const [poolName, pool] of Object.entries(state.poolPositions)) {
      for (const particle of pool) {
        assert.ok(Number.isFinite(particle.x) && Number.isFinite(particle.y), "natural ecology positions must remain finite");
        assert.ok(particle.x >= 0 && particle.x <= state.width && particle.y >= 0 && particle.y <= state.height, `natural ecology ${poolName} escaped world bounds: ${JSON.stringify({ particle, width: state.width, height: state.height, tick: state.tick })}`);
      }
    }
    naturalCheckpoints.push({ tick: state.tick, dots: state.dots, lava: state.lava, crust: state.obsidianCells, water: state.water, biomatter: state.biomatter, minerals: state.mineralDustPositions.length });
  }
  const naturalEnd = await page.evaluate(() => window.MeatwarePrimordial.snapshot());
  assert.equal(naturalEnd.tick - naturalStart.tick, 12000, "deterministic long-run advancement must execute the requested number of ticks");
  assert.equal(naturalEnd.lavaRiseStarted, true, "the first naturally formed obsidian crust must activate lava rise");
  assert.ok(naturalEnd.obsidianCells > 0 && naturalEnd.obsidianMass > 0, "the unassisted opening world must form an obsidian crust");
  assert.ok(naturalMatterDrift < 1e-5, `natural geology and atmospheric transfers drifted matter by ${naturalMatterDrift}; start=${JSON.stringify(naturalStart.matterPools)} end=${JSON.stringify(naturalEnd.matterPools)}`);
  assert.deepEqual(errors, [], "natural long-horizon development must not emit uncaught browser errors");
  console.log("Natural long-horizon ecology", JSON.stringify({ naturalStart: { matter: naturalStart.trackedMatterMass, energy: naturalStart.trackedEnergy }, naturalEnd: { tick: naturalEnd.tick, crust: naturalEnd.obsidianCells, obsidianMass: naturalEnd.obsidianMass, water: naturalEnd.water, biomatter: naturalEnd.biomatter, mineralDust: naturalEnd.mineralDustPositions.length, matterDrift: naturalMatterDrift, energy: naturalEnd.trackedEnergy }, checkpoints: naturalCheckpoints }));

  assert.deepEqual(errors, [], "browser must not emit uncaught errors");
  console.log("Primordial browser smoke passed", JSON.stringify({ initial, moving, reset }));
} finally {
  await browser.close();
}
