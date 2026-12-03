# Meatware: Primary Reconstruction

**Role:** Primary implementation  
**Status:** Foundational design, implementation not yet validated  
**Research target:** Emergence of persistent organisation, repeatable state transfer, heritable variation, differential propagation, selection and cumulative adaptation.

## Identity

Meatware is an abstract computational laboratory. It does not encode organisms, cells, genes, species, metabolism, reproduction or fitness as privileged substrate concepts. These may be interpretations made by external analysis.

The research question is whether interacting, persistent and variable configurations can generate evolution-like processes without those outcomes being built into the model.

## Primary design thesis

The primary version favours an explicit, inspectable, compositional substrate:

- Individually identified state-bearing entities and relations.
- Recursive relations; no mandatory tree, root, owner or hierarchy.
- Extensible typed properties rather than a fixed catalogue of domain-specific classes.
- Explicit transformation proposals and atomic boundary commits.
- A simple sequential reference execution path.
- Deterministic, versioned randomness and exact replay where the selected numeric/runtime contract permits it.
- Append-only provenance and immutable baseline experiments.
- Analysis and rendering are read-only observers.
- Optimisation is accepted only against a measured reference and declared fidelity contract.

These are engineering choices, not claims that this is the only valid model of emergence.

## Model layers

1. **Substrate:** identity, state, entities, relations and configuration.
2. **Dynamics:** rules, candidate interactions, proposals, conflicts and committed transitions.
3. **Environment:** fields, resources, transport, gradients, disturbances and constraints.
4. **Analysis:** transfer, variation, propagation, persistence, diversity, novelty and adaptation evidence.
5. **Experimentation:** manifests, seeds, controls, snapshots, branches and statistical comparisons.
6. **Presentation:** read-only inspection and visualisation.

No layer may smuggle biological categories into substrate semantics.

## Research safeguards

- No universal fitness score.
- No presumption that complexity increases or is beneficial.
- No privileged reproduction operation.
- No hardcoded evolutionary outcome.
- No observer mutation.
- No silent approximation or optimisation.
- No deletion of negative results or anomalies.
- No claim of emergence based on appearance alone.

## Initial build sequence

1. Define portable state values, identity and recursive relations.
2. Define configuration invariants and canonical serialization.
3. Define proposal/commit semantics and conflict handling.
4. Build a small headless reference runtime.
5. Add deterministic replay and property-based invariants.
6. Add general rule scheduling and environmental processes.
7. Add read-only measurements and experiment manifests.
8. Add alternative execution backends only after reference behaviour exists.

## Success criterion

A result is useful only when its assumptions are explicit, its run can be reconstructed under a declared reproducibility contract, its causal evidence is inspectable, and competing explanations can be tested.
