# Primordial ecology: 52 implementation increments

This is the execution record for the dots-and-lava branch. An increment is a distinct implementation, diagnostics, or verification change; this list is not a claim that the work is merged, deployed, or hardware-validated.

## Completed increments

1. Coherent, time-varying horizontal and vertical atmospheric wind.
2. Lava-centred thermal plume vectors.
3. Particle-size and aggregate-mass-dependent atmospheric response.
4. Wind-aware reaction-jet steering.
5. Altitude-dependent atmospheric density.
6. Density-scaled buoyancy and air response.
7. Stronger plume response for thermal-sensing aggregates.
8. Lateral-velocity emergency jet correction.
9. Geothermal energy recharge weighted by local thermal influence.
10. Small inherited gene variation during accretion.
11. Aggregate-mass-dependent aerodynamic drag.
12. Wind advection of airborne water droplets.
13. Mass- and momentum-weighted water coalescence.
14. Coalescence of airborne as well as settled droplets.
15. Terrain-gradient-driven downslope water movement.
16. Persistent horizontal runoff velocity.
17. Heat-driven partial evaporation of surface water.
18. Surface-area-dependent water evaporation.
19. Surface-area-dependent lava evaporation.
20. Transfer of finite lava thermal energy into atmospheric vapour.
21. Proportional atmospheric moisture allocation across particles.
22. Wind transport of loose mineral grains.
23. Thermal updraft transport of mineral grains.
24. Mass- and momentum-conserving mineral grain aggregation.
25. Water-volume-dependent obsidian weathering.
26. Momentum transfer when mineral grains are absorbed by aggregates.
27. Mineral grain position and velocity diagnostics.
28. Finite water uptake by organic matter.
29. Momentum exchange between organic motes and water.
30. Hydration-dependent organic decomposition rate.
31. Mass-, energy- and momentum-conserving organic patch aggregation.
32. Preservation of dry-mass baseline during organic aggregation.
33. Momentum transfer during aggregate feeding.
34. Momentum-aware condensation of detritus into water.
35. Explicit water momentum diagnostics.
36. Explicit mineral momentum diagnostics.
37. Explicit organic momentum diagnostics.
38. Per-particle velocity and atmospheric-density diagnostics.
39. Per-particle moisture diagnostics.
40. Heterogeneous obsidian-profile fixtures for terrain tests.
41. Explicit matter-pool breakdown.
42. Explicit usable-energy-pool breakdown.
43. Live tracked-matter HUD readout.
44. Live stored-energy HUD readout.
45. Live water/food/mineral pool-count HUD readout.
46. Regression test for proportional humidity uptake.
47. Regression tests for water pooling, runoff and thermal evaporation.
48. Regression tests for mineral transport, weathering and aggregation.
49. Regression tests for organic hydration, decomposition and aggregation.
50. CI syntax validation of the embedded browser simulation script.
51. Mixed-pool integration regression: 120 repeated ticks across detritus, lava, water, organic matter and mineral fragments, with matter and tracked-energy conservation checked after every tick.
52. Deterministic 12,000-tick natural-start regression, with world-bound checks across every pool, long-run matter/energy ledger checks, and verification that the first obsidian crust and initial water form without fixtures. Fixed two defects exposed by the run: fresh eruptions spawned below the world, and dot accretion averaged carried moisture instead of conserving its mass.

## Verification boundary

- The changes are on `aerial-aggregate-evolution` and PR #18.
- Rust validation and Chromium browser verification passed on `d141fd3b76730624eaef4979597f4ea647995ca0` (2026-12-17). The browser run includes a 120-tick mixed-pool conservation regression and a deterministic 12,000-tick natural-start run. The natural run formed 29 obsidian profile cells and one water droplet; tracked matter drift was `4.93e-10` and tracked energy remained finite and non-negative.
- The long-run test also exposed a genuine moisture-accounting bug during aggregate accretion; merging now sums carried moisture instead of averaging it away. Fresh lava eruptions now spawn at the world floor rather than below the visible world.
- This is not yet evidence of a self-sustaining ecology: by the end of the 12,000-tick run, all free detritus had been converted or consumed, with no organic or mineral pool established. Long-horizon population persistence remains the next unresolved problem.
- Earlier failing runs exposed and helped fix a thermal-state ordering bug, incorrect isolated-fixture drag, and momentum transfer gaps; the latest full browser smoke is green.
- No Moto g57 hardware benchmark has been run.
- PR #18 remains draft, open, unmerged and undeployed.
- The energy ledger tracks usable/chemical energy and recorded jet work; it is not a complete thermodynamic solver.
