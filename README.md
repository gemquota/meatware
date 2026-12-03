# Meatware

**Primary reconstruction: an explicit, compositional research substrate for investigating emergent evolution.**

Meatware asks whether persistent organisation, repeatable state transfer, heritable variation, differential propagation, selection and cumulative adaptation can arise from general interactions without encoding biological categories into the substrate.

This repository is the **primary track**. It favours explicit identity, state-bearing recursive relations, atomic transformations, a sequential reference runtime and strong inspectability.

## Design documents

- [Primary reconstruction charter](docs/PRIMARY_RECONSTRUCTION.md)
- [Dual-track design and polarity matrix](docs/DUAL_TRACK_DESIGN.md)

The historical Organoids documentation import remains under [docs/organoids](docs/organoids/) as preserved project material. It is not the Meatware specification.

## Initial implementation

The Rust crate currently provides opaque entity/relation identity, extensible property values, recursively nestable relations, explicit retirement rules and rejection of non-finite numeric state.

This is only the substrate foundation. Dynamics, environment, experiment orchestration, analysis and visualisation remain to be built and verified.

## Scientific constraints

- No biological primitives or privileged reproduction operation.
- No universal fitness score or assumption that complexity is progress.
- No hardcoded evolutionary outcomes.
- Analysis and visualisation remain observational.
- Baselines, negative results and anomalies must be preserved.
- Optimisations require measured comparison against a reference.

## Companion alternative

The intentionally opposing field-first implementation is developed independently in [gemquota/meatware-](https://github.com/gemquota/meatware-), under `alternative/`. The two tracks share scientific validity constraints, not implementation architecture.
