# Meatware 0.0.18 — Isometric Polyhedral Predators

- Render the world on a solid, subdued ground plane with a fitted isometric camera projection.
- Keep pointer selection aligned with the isometric camera transform.
- Platonic solids begin folded with one face resting on the ground plane.
- Each cycle unfolds for two pulses, refolds for two pulses, then breathes through two folded pulses before repeating.
- Solids wander independently within the world.
- During unfolding, solids capture nearby organisms as prey; prey cling to the shell and draw inward while a faint absorption glow appears.
- Existing organisms are prey, not competing predators. The five Platonic solids are the predator population.
- Preserve the existing ecology, checkpoint state, and mobile-friendly rendering budget.
