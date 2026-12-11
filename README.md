# Meatware

**Current experimental browser release:** `0.0.3` · [Release notes](RELEASE_NOTES.md)

Primary reconstruction of an abstract computational substrate for studying emergence, persistent organisation, variation, inheritance-like transfer, selection and cumulative adaptation without hardcoding biological categories.

## Design position

The primary implementation favours explicit, inspectable state:
- identified entities with extensible properties;
- recursively composable, typed relations;
- explicit transition proposals and atomic commits;
- a sequential reference execution model;
- deterministic, versioned randomness and replay where the runtime contract permits;
- append-only provenance and immutable experiment baselines;
- read-only analysis and rendering.

These are hypotheses to test, not universal truths.

## Repository layout

- `src/`: primary Rust reference engine.
- `docs/PRIMARY_DESIGN.md`: architecture and scientific contract.
- `docs/DUAL_TRACK.md`: comparison protocol with the alternative.

## Current implementation

The initial substrate supports entity and relation identities, recursive relation endpoints, extensible values, explicit retirement constraints and finite-number validation. Dynamics, environments, experiments and analysis are subsequent layers.

## Scientific constraints

No privileged organism, cell, gene, reproduction or fitness primitives. No assumption that complexity is progress. No hardcoded evolutionary outcomes. Negative results and anomalies remain part of the record.

## Alternative

The deliberately opposing field-first implementation lives at the root of [gemquota/meatware-](https://github.com/gemquota/meatware-). Both tracks share correctness constraints, not implementation assumptions.

Run tests with `cargo test`.
