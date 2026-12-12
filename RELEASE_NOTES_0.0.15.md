# Meatware 0.0.15 — Turtle Physics

- Reworked turtle silhouettes with layered carapace shading, deeper shell rims, scute relief, articulated limbs, and animated swimming strokes.
- Nested turtle transforms now inherit the carrier's motion instead of drifting independently.
- Shell support uses a larger consistent contact envelope; organisms retain host identity while carried.
- Organisms crossing the support boundary enter a falling state, accelerate downward, lose energy, and continuously scale down until culled.
- Added local spatial-grid soft-body collisions and damped rebound between organisms sharing a shell.
- Spawn placement now consumes the simulation's seeded RNG, restoring deterministic reset and replay behavior.
- This remains a 2D approximation: the shell is an elliptical support surface, not a deformable 3D collision mesh.
