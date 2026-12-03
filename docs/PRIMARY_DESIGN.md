# Primary design contract

## Research question

Can evolution-like processes arise from general interacting state configurations when persistent organisation, repeatable transfer, variation, differential propagation and cumulative adaptation are measured rather than supplied as privileged concepts?

## Substrate

A world contains identified entities and typed relations. Relations may reference entities or other relations, allowing recursive composition without imposing a tree or single owner. Properties use extensible values rather than a fixed biological taxonomy.

## Dynamics

Rules generate transition proposals. Proposals are validated, conflicts are resolved under an explicit policy, and accepted changes commit at declared boundaries. No rule may mutate the world through the analysis interface.

## Execution and evidence

A simple sequential engine is the reference semantics. Random streams, numeric policy, configuration and model version are part of each experiment manifest. Exact replay is targeted where feasible; deviations must be explicit. Event history is append-only.

## Layers

1. State substrate and identity.
2. Dynamics, proposal generation and commit semantics.
3. Environment, fields, resources and flux.
4. Analysis of persistence, transfer, variation, propagation and adaptation.
5. Experiment manifests, snapshots, branching and comparison.
6. Read-only visualisation.

## Non-goals and safeguards

- No built-in biological categories.
- No privileged reproduction operation.
- No universal fitness score.
- No assumption that greater complexity is better.
- No observer mutation.
- No silent approximation.
- No emergence claims based on visual appearance alone.

## Development order

1. Substrate invariants and canonical state representation.
2. Transition proposals, conflict resolution and atomic commits.
3. Deterministic snapshots and replay contract.
4. General rule scheduler.
5. Environment and transport.
6. Experiment manifests and branching.
7. Measurements with uncertainty and causal limitations.
8. Optimised backends validated against reference behaviour.
