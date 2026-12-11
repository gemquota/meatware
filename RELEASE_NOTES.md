# Meatware discrete 0.0.4

**Release type:** visual and interaction upgrade  
**Theme:** recursive spectral ecology · abstract organic geometry · navigable field

## Visual system
- Rebuilt the cached mycelium layer with denser recursive branching, elliptical interference structures and luminous spore nodes.
- Added spectral morphology contours and tendrils to agents without per-agent blur or expensive post-processing.
- Added controls for fractal complexity, field interference, spectral range, morphology scale, lineage visibility, resource intensity and motion traces.
- Kept procedural geometry cached offscreen; visual complexity controls invalidate the cache only when changed.

## Slider primitive
- Replaced the six basic ecology ranges with 15 grouped parameter sliders across ecology, visual field and camera.
- Added editable min/max bounds, linear/log scale switching, 1×/4×/16× precision zoom, parameter help, individual/group/all resets and local persistence.
- Kept the existing simulation inputs as the compatibility interface; slider changes do not reconstruct the simulation engine.

## Camera
- Added drag pan, wheel zoom, touch pinch zoom, two-finger rotation, selected-entity following, fit-world and macro presets.
- Camera transforms affect rendering and entity picking, not simulation coordinates.
- Capped canvas backing resolution to reduce mobile fill cost.

## Verification
- Seeded replay and checkpoint round-trip pass.
- Browser smoke verifies the 15 sliders, camera controls and live metrics.
- Rust validation passes.
- The browser benchmark measures the desktop CI environment only; it is not an Android Adreno 710 FPS claim.
- This remains a rendering and interaction release, not a new ecology model.
