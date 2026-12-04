# Eiko | An engineering layer for agent ecosystems

Eiko is an organization and maintenance layer for people building software with coding agents. It turns a fast-changing collection of tools, services, skills and context into a project model that can be understood, maintained and improved. Its organizing unit is a decision about a real workflow: what changed, why it matters, what a trial showed and whether the owner approved it.

[Product website](https://www.tryeiko.com) · [Product gallery](docs/gallery.md) · [Architecture](docs/architecture.md) · [Engineering decisions](docs/engineering.md)

![Eiko ecosystem map grouping a project's build tools, services, context and agents](media/ecosystem-map.webp)

*Ecosystem map from the portfolio walkthrough; the visible “Design data” label identifies the demonstration state.*

[View all screenshots and demos →](docs/gallery.md)

## Why the system exists

A new model or package release is useful only in the context of a project that can benefit from it. Eiko connects discovery to the operations a project actually performs, then carries that context through a bounded trial and a retained decision. Existing coding harnesses do the implementation work; shared briefings and memory keep their understanding consistent.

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
