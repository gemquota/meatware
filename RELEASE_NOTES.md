# Meatware 0.0.2

**Release type:** experimental engineering release  
**Architecture:** discrete entities, relations and agent ecology

## Changes
- Deterministic PRNG state is explicit and included in checkpoints.
- Save/load and export/import now preserve the random stream, counters, parameters, lineage and population state.
- Import validates IDs, finite numeric values, diets and resource records before replacing the active world.
- Wrapped-world cohesion now uses minimum-image relative offsets, avoiding the false centre-of-world pull at the seam.
- Added grazer population and mean-energy diagnostics.
- Added Chromium smoke tests for seeded replay, checkpoint round-trip, controls and runtime errors.

## Known limits
- The engine is a bounded 2D toy ecology, not a biological model.
- Neighbour search remains all-pairs and population-capped.
- Trait inheritance is intentionally simple; no sex, explicit mating or multi-stage life history is modeled in this release.
