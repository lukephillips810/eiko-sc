# Eiko | An engineering layer for agent ecosystems

**Keeping an AI-built product working requires knowing what it depends on, which changes matter, and why a proposed upgrade is worth shipping.** Eiko connects those questions through a revisioned ecosystem map, isolated trials and decision memory.

Founded and built by **Luke Phillips**. [Product website](https://www.tryeiko.com) · [Portfolio walkthrough](https://lukekphillips.com/#eiko-walkthrough) · [Architecture](docs/architecture.md) · [Engineering decisions](docs/engineering.md)

![Eiko ecosystem map grouping a project's build tools, services, context and agents](media/ecosystem-map.webp)

*Approved portfolio screenshot. The visible “Design data” label identifies this as a demonstration state; its counters and pending change are not production telemetry.*

## System overview

Eiko sits between coding harnesses and GitHub. It manages the surrounding project knowledge and maintenance process while existing coding agents perform the work. A scanner records tools, workflows, services and source evidence; frontier discovery matches relevant releases to that model; candidate changes are compared in isolated mirrors before an approved winner reaches GitHub.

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

## What the architecture emphasizes

- **Evidence-backed inventory:** distinguish a dependency found in source from a configured or connected service.
- **Relevant discovery:** canonicalize release identity and match changes to actual operations and owner goals.
- **Comparable trials:** retain the recommended branch, prune losing candidates, and record measured cost.
- **Shared context:** MCP and OAuth let supported harnesses read a consistent briefing and project memory.
- **Accountable autonomy:** a versioned policy constrains eligible changes, and receipts retain the policy behind a shipment.

**Stack:** React and Vite frontend, Vercel hosting, Supabase authentication and Postgres with row-level security, MCP/OAuth integration, and a Claude Sonnet-backed assistant. Related platform services use TypeScript; frontend and backend source areas are distinct.

## Scope and status

This case study describes Luke's confirmed product architecture and inspects local scanner and policy implementation. The product also covers scheduled agent check-ins, health summaries, config drift and token/cost reporting. This publication did not rerun application tests, connect providers or validate all deployed workflows. The screenshot is a design/demo state, not evidence of an autonomous production upgrade.

Only documentation and reviewed media are published. Application repositories, credentials, provider configuration, customer data and trial logs remain private. See [publication notes](docs/publication.md).
