# Meatware 0.0.11

## Mobile world framing and navigation

- World dimensions are now derived from the device viewport aspect ratio, preserving a phone-shaped (or landscape phone-shaped) world.
- World area is doubled relative to the previous 0.0.10 dimensions.
- Initial camera framing fits the complete world to the viewport.
- Minimum zoom is the fit scale; zooming out beyond the full-world view is disabled.
- Drag panning is clamped to world bounds.
- Bioluminescent organism-to-organism connection filaments are limited to 220 world units, preventing long-distance luminous lines.
- Existing ecology, species, hybridization, fusion, and field systems are retained.

## Validation notes

This release changes camera geometry and world dimensions. Existing saved worlds are not resized by this change; fresh resets use the new viewport-derived world dimensions. Mobile-device performance and touch behavior still require on-device verification.
