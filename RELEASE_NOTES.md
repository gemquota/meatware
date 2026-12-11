# Meatware discrete 0.0.5

**Release type:** modular organism and morphogenetic field upgrade  
**Visual direction:** full-spectrum psychedelic ecology · bioluminescent super-organisms · shifting diffuse fields

## Modular super-organisms
- Nearby socially compatible organisms can recruit into assemblies of up to 14 members.
- Members remain individually simulated organisms with independent energy, age, traits and motion.
- Elastic internal links preserve a flexible assembly rather than collapsing members into one sprite.
- Assemblies can recruit additional organisms and merge with nearby compatible assemblies.
- Pulsing, travelling colour signals follow internal links; a second closed perimeter vein wraps around the whole assembly.

## Collision and dynamics
- Spatially bucketed organism contacts.
- Three-pass iterative positional correction, mass-weighted response, restitution and tangential friction.
- Stronger contact friction between conjoined members.
- Elastic spring constraints preserve assembly geometry while allowing deformation.
- Contact solving occurs after the base movement step and before rendering.

## Diffuse morphogenetic fields
- Eight drifting field sources: attract, repel, morph, scale, chromatic, vortex, social and flow.
- Soft radial falloff and continuously shifting field radii/strength.
- Fields affect motion, speed, size, sociality, avoidance, body elongation, asymmetry, lobe count and coloration.
- Morphology and phenotype change gradually rather than switching between fixed forms.

## Visual system
- Full-spectrum branching fractals over an indigo/violet field.
- Animated diffuse colour gradients, interference rings and spectral contours.
- Organisms continuously deform through multi-lobed silhouettes and changing body proportions.
- Veins pulse across members and around the complete assembly.

## Controls
- 24 slider primitives in four groups: ecology, visual field, morphogenesis and camera.
- Added controls for recruitment, assembly elasticity, collision fidelity, field influence/diffusion, morphogenesis, vein signalling and psychedelic intensity.
- Existing precision zoom, editable bounds, linear/log modes, resets and local persistence remain.

## Verification
- Seeded replay and checkpoint round-trip.
- Browser checks for all 24 sliders, camera controls, modular joining, diffuse fields and conjoined collision separation.
- Rust validation remains part of the release workflow.
- Desktop CI benchmark is not an Android Adreno 710 performance claim.


## 0.0.6 — Transparent fluid ecology
- Removed the decorative full-screen background, radial world wash, fractal mycelium wallpaper, and broad decorative contour bands. The simulation canvas now clears to transparency.
- Reworked modular communication into soft, undulating, multi-strand colour ribbons with irregular, low-contrast assembly envelopes instead of crisp dashed links and hard perimeter outlines.
- Replaced distinct entity boundary rings with overlapping translucent membrane lobes and asymmetrical internal folds.
- Increased per-entity phenotype spread and continuous variation in size, speed, sociality, avoidance, lobe count, elongation, asymmetry, and hue.
- Diffuse fields now drift, pulse, and vary their radius and strength on multiple timescales.


## 0.0.7 — Modular geometry and self-knotting filaments
- Introduced six creature visual families: clustered luminous spheres, radial Metatron-inspired cube geometry, soft multi-lobed bodies, unfolding/refolding polyhedral nets, modular polygonal components, and nested ellipsoidal forms.
- Super-organism vein phase now modulates each member's internal ellipses and component geometry.
- Soft-bodied organisms develop temporary split/merge envelopes and pull toward nearby soft-bodied partners before separating again.
- Added animated Platonic-style face nets that unfold and refold through changing base orientations.
- Added diffuse gas clouds with multiple density layers and changing opacity.
- Added pseudo-3D geometric knot filaments that loosen and re-form as animated torus-knot paths.


## 0.0.8 — 54-species radiation and boundary conditions
- Replaced the six coarse visual labels with a 54-species taxonomy: six distinct families, three subfamilies per family, and three named species per subfamily.
- Every new organism receives a deterministic family, subfamily, species ID, and species name; subfamily/species variants alter geometry, component counts, folding, and colour phase rather than merely changing a label.
- Added family-specific locomotion signatures and continuous phenotype modulation, including field-driven movement, morphology, and chromatic drift.
- Added a live world-wrap / solid-border toggle; edge distance, movement, collision correction, and visible boundary treatment follow the selected mode.
- Raised the population control to 2,200 and the reproduction/manual-spawn ceiling to 2,600 (10× the previous 260 cap). Resource replenishment scales with population. This raises the supported population ceiling; it is not a claim that every device sustains 10× throughput.
