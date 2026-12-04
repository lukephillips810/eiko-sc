# Architecture and data model

## The project model is the common reference

A useful maintenance recommendation must identify the affected project revision, the operation that depends on a component, the owner's constraints and the evidence behind the proposal. Eiko's ecosystem map is the visual view of that model, rather than an independent inventory with its own truth.

The scanner groups components into build tools, services, context and agents. Each part has an identity, kind, status, source evidence and optional version. Status distinguishes `in-source`, `configured`, `present`, `detected` and `connected`. Finding a package name must not silently promote it to a live integration.

| Record | Important relationships | Why it exists |
|---|---|---|
| Project snapshot | Revision, components, evidence paths, operations | Make the current system explainable |
| Release candidate | Canonical release identity, affected operation or goal | Avoid duplicate or irrelevant recommendations |
| Trial | Candidate, isolated branch, checks, cost, result | Compare concrete alternatives |
| Decision | Trial evidence, verdict, owner reason | Preserve why a change was accepted or rejected |
| Policy | Version, categories, mode, usage limits | Bound delegated authority |
| Receipt | Decision basis, policy reference, dispatch and cost | Explain what happened under which authority |

## From release to retained decision

```mermaid
sequenceDiagram
  participant Scanner
  participant Model as Project model
  participant Discovery
  participant Trial as Isolated mirror
  participant Owner as Owner or saved policy
  participant Memory as Decision memory
  Scanner->>Model: Components with source evidence
  Discovery->>Model: Match canonical release to operation
  Model->>Trial: Candidate with revision and constraints
  Trial-->>Owner: Comparable checks and measured cost
  Owner->>Memory: Verdict, reason and policy reference
  Owner-->>Trial: Retain approved winner
```

## Worked change: a relevant dependency release

An announcement alone is not an upgrade proposal. Eiko first resolves the canonical release and matches it to a component and operation in the current project model. The candidate carries that context into an isolated mirror, where alternative branches can be checked against the same starting revision. Comparison retains the checks, result and measured cost that justify a recommendation.

The decision boundary then combines evidence with authority. An owner can review the concrete candidate; a saved policy can act only within its categories, limits and evidence requirements. The resulting receipt preserves the decision basis and the policy version. Losing branches can be pruned while the attempted alternatives and reasons remain in decision memory. This makes the next agent's briefing more useful than a list of previous commits.

| Stage | Durable identity | Operational concern |
|---|---|---|
| Discovery | Canonical release and affected operation | Multiple announcements must not duplicate a proposal |
| Trial | Source revision, branch and candidate | Alternatives need a comparable starting point |
| Comparison | Checks, result and actual usage | Missing cost cannot become zero cost |
| Decision | Owner verdict or saved policy version | A recommendation does not grant shipping authority |
| Receipt | Dispatch identifier and decision basis | Deduplicate usage while counting failed dispatched work |

## Harness and repository integration

MCP/OAuth provides a common project briefing to supported coding harnesses. Imported provider setup helps reveal overlap and drift. Scheduled check-ins contribute versions, errors, failing runs, configuration and usage observations. Those observations feed health and optimization views; a missing observation must not become an invented healthy result.

The trial architecture runs candidate branches in an Eiko-owned mirror outside the user's active repository. This isolates speculative changes and makes pruning possible without altering the developer's working tree. Approval chooses a concrete result for GitHub, not a vague request for an agent to improve the project.

The React/Vite interface and TypeScript platform services have separate responsibilities: the interface presents the project model, while platform services manage shared context and integrations.

## Compact workflow reference

```mermaid
flowchart LR
  P[Project and harness setup] --> S[Revisioned ecosystem model]
  N[Deduplicated release news] --> M[Match to used operations and goals]
  S --> M
  M --> T[Isolated branch trials]
  T --> E[Evidence and cost comparison]
  E --> A[Owner or scoped policy decision]
  A --> G[Approved GitHub change]
  A --> D[Decision memory and receipt]
  D --> S
```

## A maintenance cycle, not an isolated recommendation

The project model links a release to an operation and a source revision. That relationship is more useful than a generic list of trending tools: a candidate can explain which workflow it affects and which constraint it must preserve. Agent setup imports and scheduled check-ins add evidence about configuration drift, failures and usage without treating a missing observation as a healthy state.

Trials belong in a mirror outside the active checkout. Keeping candidates separate supports comparison, retention and pruning while preserving the starting revision. The output of a trial is a body of evidence for a decision, not permission to ship. Approval and dispatch check the applicable policy again because source, cost or authority may have changed since the trial began.

Decision memory connects the loop. The attempted alternative, measured result, verdict and reason become part of the next briefing. A new release can be evaluated in light of a previous rejected change rather than forcing each coding agent to rediscover the same constraints. Repeated tasks can become proposed skills or scheduled checks through that same review process.

The technical challenge is preserving meaning across interfaces: source evidence becomes a component state, a component becomes a relevant trial, a trial becomes an approved change, and the receipt records the exact decision basis. The public policy example demonstrates one of these boundaries without requiring a connected provider or delivery service.
