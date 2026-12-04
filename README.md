# Eiko | An engineering layer for agent ecosystems

Eiko is an engineering layer that makes AI-built software easier to understand and maintain. It connects a project's dependencies, services, context and agents to relevant changes, isolated trials and a record of why each decision was made.

[Product website](https://www.tryeiko.com) · [Portfolio walkthrough](https://lukekphillips.com/#eiko-walkthrough) · [Architecture](docs/architecture.md) · [Engineering decisions](docs/engineering.md)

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

## Code example

[Policy and usage evaluator](examples/README.md) demonstrates trial and freshness gates, bounded policy decisions and receipt-derived usage. The example includes synthetic tests and runs locally without credentials or external services. The full application remains private.

## Current scope

The project spans ecosystem scanning, release discovery, candidate trials, approval policy, decision memory and scheduled health/usage check-ins. The scanner and policy evaluator provide concrete foundations: evidence-backed component states, versioned permissions and receipt-derived usage. End-to-end provider and upgrade integrations are still being completed. The screenshot uses demo data.

Eiko supports existing coding harnesses through shared project context rather than requiring a new editor. [Credits and references](docs/credits.md).
