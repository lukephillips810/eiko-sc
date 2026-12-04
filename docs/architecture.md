# Architecture and data model

## The project model is the common reference

A useful maintenance recommendation must identify the affected project revision, the operation that depends on a component, the owner's constraints and the evidence behind the proposal. Eiko's ecosystem map is the visual view of that model, rather than an independent inventory with its own truth.

The inspected scanner groups components into build tools, services, context and agents. Each part has an identity, kind, status, source evidence and optional version. Status distinguishes `in-source`, `configured`, `present`, `detected` and `connected`. Finding a package name must not silently promote it to a live integration.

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

## Integration boundaries

MCP/OAuth provides a common project briefing to supported coding harnesses. Imported provider setup helps reveal overlap and drift. Scheduled check-ins contribute versions, errors, failing runs, configuration and usage observations. Those observations feed health and optimization views; a missing observation must not become an invented healthy result.

The trial architecture runs candidate branches in an Eiko-owned mirror outside the user's active repository. This isolates speculative changes and makes pruning possible without altering the developer's working tree. Approval chooses a concrete result for GitHub, not a vague request for an agent to improve the project.

The public React/Vite site, dashboard workspaces and platform backend have separate source areas. This showcase does not imply that one frontend directory contains every backend subsystem.

Reviewed landmarks: scanner `types.ts`, policy `evaluate.ts`, local project documentation and the confirmed portfolio technical description. These are explanatory source references; application files are not redistributed.
