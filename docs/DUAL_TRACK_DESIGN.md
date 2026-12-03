# Meatware Dual-Track Design

The repositories are independent implementations of the same research question. They are not a production branch and a deliberately broken branch.

| Dimension | Primary: `gemquota/meatware` | Alternative: `gemquota/meatware-` |
|---|---|---|
| Fundamental representation | Explicit entities and state-bearing relations | Continuous fields and distributed state; structures inferred from patterns |
| State ownership | Explicitly addressed items | Spatial/field regions and local state |
| Organisation | Persistent recursive graph | Transient patterns, gradients and flow; persistence is measured, not represented as a universal object |
| Time | Discrete logical boundaries | Continuous or asynchronous local evolution |
| Updates | Propose, resolve, atomically commit | Local differential/update processes with bounded asynchronous coupling |
| Execution | Sequential reference semantics first | Parallel/local execution first, with statistical controls |
| Randomness | Versioned streams and exact replay target | Ensembles, counter-based/local stochastic processes and distributional reproducibility |
| History | Explicit append-only transition/event history | Sparse observation, checkpoints and sampled causal probes |
| Reproducibility | Bitwise/state-hash reproducibility where feasible | Statistical/trajectory-family reproducibility; exact identity is not assumed |
| Composition | Explicit relations can recursively reference relations | No universal composition primitive; coherent structures are detected from field topology and dynamics |
| Rules | Explicit declarative rule descriptors | Local constitutive laws and boundary conditions |
| Environment | Explicit configurable environment module | Environment is co-evolving fields and boundary fluxes |
| Measurement | Entity/relation and lineage-like evidence | Spatial/field topology, recurrence, information flow and ensemble statistics |
| Optimisation | Preserve a reference path; optimise after profiling | Hardware-shaped kernels and approximation-aware execution from the outset |
| UI | Instrument panel over a headless engine | Live field observatory; rendering is still non-authoritative |
| Default bias | Explicitness, auditability, compositional generality | Continuity, locality, throughput, distributed emergence |

## Shared invariants

Neither implementation may violate scientific correctness to maintain the polarity. Both must:
- avoid hardcoded biological outcomes and privileged reproduction;
- avoid universal fitness and complexity-as-progress;
- keep analysis from changing the model;
- record model assumptions and interventions;
- preserve negative results;
- quantify approximation and uncertainty;
- distinguish observation from interpretation;
- expose limitations honestly.

## How to use the opposition

For each major decision:
1. State the problem and constraints.
2. Record the primary design and its strongest rationale.
3. Construct the strongest plausible opposite design.
4. Identify which assumptions differ and which correctness constraints remain shared.
5. Implement small representative prototypes where the trade-off is empirical.
6. Compare scientific validity, throughput, memory, interpretability, reproducibility and implementation complexity.
7. Keep both results, including negative results.

Do not invert a proven invariant merely to appear opposite. Where an apparent opposite is incorrect, unsafe, incoherent or scientifically invalid, document the rejection and choose the nearest valid alternative.

## Legacy implementation

The pre-existing Rust/WASM MVP in this repository is a historical prototype of the explicit graph/event-log direction. It is not automatically the new alternative. It remains available as a comparison artifact while the alternative is developed separately.
