# Eiko | An engineering layer for agent ecosystems

**Keeping an AI-built product working requires knowing what it depends on, which changes matter, and why a proposed upgrade is worth shipping.** Eiko connects those questions through a revisioned ecosystem map, isolated trials and decision memory.

Founded and built by **Luke Phillips**. [Product website](https://www.tryeiko.com) · [Portfolio walkthrough](https://lukekphillips.com/#eiko-walkthrough) · [Architecture](docs/architecture.md) · [Engineering decisions](docs/engineering.md)

![Eiko ecosystem map grouping a project's build tools, services, context and agents](media/ecosystem-map.webp)

*Ecosystem map from the portfolio walkthrough; the visible “Design data” label identifies the demonstration state.*

## System overview

Eiko sits between coding harnesses and GitHub. It manages the surrounding project knowledge and maintenance process while existing coding agents perform the work. A scanner records tools, workflows, services and source evidence; frontier discovery matches relevant releases to that model; candidate changes are compared in isolated mirrors before an approved winner reaches GitHub.

![Eiko architecture: components, workflow and execution boundaries](media/architecture.png)

[Explore the architecture and interface contracts →](docs/architecture.md)

## What the architecture emphasizes

- **Evidence-backed inventory:** distinguish a dependency found in source from a configured or connected service.
- **Relevant discovery:** canonicalize release identity and match changes to actual operations and owner goals.
- **Comparable trials:** retain the recommended branch, prune losing candidates, and record measured cost.
- **Shared context:** MCP and OAuth let supported harnesses read a consistent briefing and project memory.
- **Accountable autonomy:** a versioned policy constrains eligible changes, and receipts retain the policy behind a shipment.

**Stack:** React and Vite frontend, Vercel hosting, Supabase authentication and Postgres with row-level security, MCP/OAuth integration, and a Claude Sonnet-backed assistant. Related platform services use TypeScript; frontend and backend source areas are distinct.

## Scope and status

The architecture covers ecosystem scanning, release discovery, isolated candidate trials, scoped approval, decision memory and scheduled health/usage check-ins. Local scanner and policy code were inspected for this case study. End-to-end provider and upgrade workflows were not rerun; the diagram describes the product architecture and the screenshot shows its demo state.

Only documentation and reviewed media are published. Application repositories, credentials, provider configuration, customer data and trial logs remain private. See [publication notes](docs/publication.md).
