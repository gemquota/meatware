# Meatware 50-increment research programme

This roadmap defines 50 independently verifiable development increments. Version labels are zero-padded milestone identifiers: `0.0.0.001` through `0.0.0.050`. They are not claims that every increment is already implemented.

## Release contract

Every increment must have:
- a runnable experiment or library capability;
- automated tests for its invariants and failure cases;
- an observable demonstration;
- reproducible initial conditions where applicable;
- documentation of limitations and numerical/model assumptions;
- a verified deployment when the increment changes the browser application.

The two repositories remain independent implementations. Shared interfaces are introduced only after their native models are independently demonstrated. No milestone is complete merely because its roadmap entry or UI exists.

## Milestones

| Version | Primary: discrete entity/relation system | Alternative: continuous field/flux system |
|---|---|---|
| 001 | Atomic explicit-world transaction baseline | Scalar-field diffusion baseline |
| 002 | Typed entity/relation schemas and multi-property inspection | Multiple coupled fields with independent state and diagnostics |
| 003 | Recursive relation endpoints and nested structure traversal | Field gradients, flux vectors and transport diagnostics |
| 004 | Property validation, constraints and schema evolution | Nonlinear reaction terms and bounded field updates |
| 005 | Deterministic rule evaluation and staged rule proposals | Local constitutive-law pipeline |
| 006 | Append-only event history and deterministic replay | Checkpoints, deterministic replay and state hashes |
| 007 | Spatial indexing and neighbourhood queries | Explicit topology and configurable boundary conditions |
| 008 | Resource accounting and conservation invariants | Conserved quantities, sources and sinks |
| 009 | Reproduction, mutation and lineage records | Pattern seeding, persistence and propagation |
| 010 | Integrated entity-world experiment and benchmark | Integrated field-world experiment and benchmark |
| 011 | Entity differentiation from local rules | Field differentiation from local dynamics |
| 012 | Adaptive relation strengths and topology | Adaptive field coupling |
| 013 | Competition, cooperation and conflict resolution | Coupled pattern competition and coexistence |
| 014 | Local self-organisation experiments | Spontaneous spatial organisation experiments |
| 015 | Hierarchical and multi-scale entities | Multi-scale field dynamics |
| 016 | Structural inheritance and lineage inspection | Persistent pattern inheritance |
| 017 | Selection and evolutionary experiments | Parameter and pattern selection experiments |
| 018 | Environment state and feedback loops | Environment-coupled field dynamics |
| 019 | Collective behaviour and group-level measurements | Distributed pattern behaviour and measurements |
| 020 | Emergence benchmark suite | Emergence benchmark suite |
| 021 | Field observations attached to explicit entities | Entity observations projected into fields |
| 022 | Field-mediated relation formation | Entity-mediated field modification |
| 023 | Shared resource dynamics across representations | Shared resource dynamics across representations |
| 024 | Discrete-continuous coupling contracts | Continuous-discrete coupling contracts |
| 025 | Hybrid simulation scheduler and state boundaries | Hybrid simulation scheduler and state boundaries |
| 026 | Cross-scale interaction experiments | Cross-scale interaction experiments |
| 027 | Coupled discrete/continuous adaptation | Coupled discrete/continuous adaptation |
| 028 | Hybrid reproduction and propagation | Hybrid reproduction and propagation |
| 029 | Unified observation and world interchange format | Unified observation and world interchange format |
| 030 | Comparative hybrid experiment suite | Comparative hybrid experiment suite |
| 031 | Explicit internal state and memory | Distributed field memory |
| 032 | Perception and observation selection | Gradient- and signal-based perception |
| 033 | Action proposals, validation and execution | Field-mediated action dynamics |
| 034 | Goal representation and goal-directed behaviour | Attractor and gradient-directed behaviour |
| 035 | Learning and model-update mechanisms | Adaptive field dynamics |
| 036 | Prediction, planning and counterfactual evaluation | Predictive field dynamics |
| 037 | Typed communication and signal routing | Signal propagation and field communication |
| 038 | Collective decision-making experiments | Distributed collective intelligence experiments |
| 039 | Open-ended adaptation test harness | Open-ended adaptation test harness |
| 040 | Intelligence evaluation and ablation framework | Intelligence evaluation and ablation framework |
| 041 | Modular experiment/plugin architecture | Modular experiment/plugin architecture |
| 042 | Stable extension APIs and versioned schemas | Stable extension APIs and versioned schemas |
| 043 | Experiment composition and orchestration | Experiment composition and orchestration |
| 044 | Parallel execution with deterministic boundaries | Parallel field execution with deterministic boundaries |
| 045 | Profiling-guided performance optimisation | Profiling-guided performance optimisation |
| 046 | Large-world and large-population scaling | Large-domain and high-resolution scaling |
| 047 | Cross-run experiment comparison | Cross-run experiment comparison |
| 048 | Automated hypothesis and parameter testing | Automated hypothesis and parameter testing |
| 049 | Reproducibility, verification and audit reports | Reproducibility, verification and audit reports |
| 050 | Integrated discrete research environment | Integrated continuous research environment |

## Completion tracking

Track each milestone in its own change set and record:
1. implementation commit;
2. tests added and test result;
3. browser/runtime evidence where relevant;
4. deployment URL and deployment run where relevant;
5. known gaps.

Do not mark a milestone complete until all applicable evidence exists. The first ten increments establish the foundations; 011–020 investigate emergence; 021–030 establish hybrid coupling; 031–040 investigate adaptive and intelligence-like behaviour; 041–050 build the research platform.


## Implementation status (2026-12-11)

Milestones 001–020 have Rust implementations in both tracks and dedicated CI coverage. Milestones 010–020 currently provide experiment/benchmark records, differentiation metrics, adaptive coupling, competition, order/interaction measures, multiscale aggregation, inheritance/selection, environmental feedback and collective statistics. Browser prototypes display this status but are not yet integrated with the Rust APIs.


## Implementation status (2026-12-11, milestones 021–050)

A shared deterministic research-platform module now provides hybrid observation/entity-field exchange records, bounded coupling contracts, hybrid snapshots and scheduling, conservation audits, spatial projection, ordered event logs and experiment validation (021–030); bounded memory, perception filtering, validated action proposals, goals, online model updates, prediction/counterfactual records, typed signal routing, weighted collective decisions and evaluation/ablation primitives (031–040); plugin descriptors, versioned schemas, experiment plans/queues, deterministic batches, performance/scale measurements, run comparison, hypothesis checks, parameter sweeps, audit reports and platform manifests (041–050). These are library primitives with unit tests. They do not constitute a fully integrated hybrid runtime, parallel execution engine, or deployed browser research environment.
