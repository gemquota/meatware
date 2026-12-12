# Meatware 0.0.13 — Blacklight Megafauna

## Visual changes
- Reworked the four living continents with saturated cyan, teal, magenta, violet and acid-green tissue palettes.
- Changed the world void to near-black so high-energy tissue, vascular pulses and organism markings have real contrast.
- Added recognizable sensory anatomy: paired luminous eyes, a breathing mouth, respiratory gills and sensory ends.
- Added layered dermal plates, contracting muscle bands, a beating multi-chamber heart and moving vascular pulse nodes.
- Increased surface-colony detail with luminous pores, nodules and symbiotic pools.
- Added eleven flexing cilia/tentacle roots per host and clear embedded host nameplates.
- Increased coastline irregularity and added slow breathing and body drift.

## Occupancy rule
Only smaller organisms (size trait <= 1.12) may occupy host territory. Larger organisms that enter a host footprint are displaced toward its perimeter and have inward velocity reflected, leaving them in open water. Small grazers can feed from the host surface; small predators can damage host tissue.

## Technical notes
The host bodies are still a lightweight procedural macro-organism layer, not independently simulated rigid bodies. Their visible movement is deformation, breathing and cilia motion. Browser checks are required before treating this release as deployed; device performance has not been measured on the Adreno 710.
