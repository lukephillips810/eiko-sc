# Eiko maintenance core

Project metadata becomes an ecosystem map and a reviewable proposal. Versioned trials, policy checks, decision memory and delivery contracts keep a proposed change tied to the source and evidence that justified it.

## Code map and significance

| Section | Classification | Engineering significance |
| --- | --- | --- |
| [Scanner](src/lib/scanner/scan.ts) and [catalog](src/lib/scanner/catalog.ts) | Static analysis | Bounded input normalization, dependency/config detection and evidence-backed status labels. |
| [Metadata sanitizer](src/lib/import/sanitize.ts) | Data minimization | Retains dependency names and script presence while dropping command bodies, MCP arguments and configuration values. |
| [Proposals](src/lib/scanner/proposals.ts) | Artifact generation | Produces concrete Markdown changes from the map without writing files. |
| [Trial controller](src/lib/frontier/island.ts) | Async state machine | Revision-bound runs, cancellation and suppression of stale completion after edits. |
| [Policy evaluator](src/lib/policy/evaluate.ts) | Authorization decision logic | Categories, full manifest/lock diff checks, current-source evidence, usage limits and unknown-cost refusal. |
| [Receipt basis](src/lib/policy/receipt-basis.ts) | Schema migration | Preserves uncertainty where older receipts cannot identify their policy basis. |
| [State model](src/lib/frontier/model.ts) | Domain contracts | Shared identities for releases, drafts, revisions, runs, approvals and receipts. |
| [Memory](src/lib/frontier/memory.ts) and [reranking](src/lib/frontier/rerank.ts) | Decision history | Keeps failed/pruned attempts and uses exact-release decisions to suppress unwanted recommendations. |
| [Delivery](src/lib/frontier/delivery.ts) | Provider boundary | Binds approval to exact source fingerprints and verifies the returned deployment identity. |
| [Workflow test](tests/workflow.test.ts) | Integration example | Connects sanitization, proposal, trial, policy and a synthetic delivery provider; no deployment occurs. |

## Run locally

Node 22.12 or newer:

```sh
cd engineering
npm install
npm test
npm run typecheck
```

The runtime code has no third-party dependencies. The tests use Vitest, synthetic project metadata and in-memory adapters. No account, environment file, database or API access is needed.

## Follow the workflow

`sanitizeScanFile → scanProject → ProposalDraft → IslandTrial → evaluatePolicy → deliverRelease`

The scanner consumes caller-supplied files, not a filesystem path. Sanitize untrusted metadata before scanning: dependency versions can contain locators, scripts can contain credentials, and MCP configuration can contain arbitrary arguments. The core scanner's filename filtering alone is not a general secret detector.

A trial belongs to a source revision and candidate version. Editing cancels the active controller, and late results cannot overwrite a newer trial even if an adapter ignores cancellation. A passing trial can still be blocked when the target base or draft revision changes.

Policy decisions use current receipt-derived usage and a bounded cost. A category name alone is insufficient: dependency changes must provide full manifest and lock-file evidence, and mixed changes fall outside the narrower category. Delivery rechecks the target, then requires verification of the exact returned deployment rather than a mutable production URL.

## Tradeoffs and scope

Static detection establishes what is declared or configured, not whether a service works. Catalog entries are recognition rules, not live integration checks. Memory selectors expect the application's normalized state and ordering. A supplied delivery provider must enforce authentication, durable idempotency and real verification; the included test provider is deliberately synthetic. Nothing in this package deploys an application or launches an external agent on its own.

## Source and adaptations

Extracted from Eiko's newer dashboard implementation. Runtime logic retains its module boundaries. Existing tests that require the full dashboard controller, application checkout or recorded project fixtures were omitted; isolated behavior tests remain, and `workflow.test.ts` adds a synthetic cross-component example. Private replay records, real source snapshots, account endpoints and provider implementations are excluded. The standalone [policy example](../examples/README.md) remains a shorter starting point. No additional redistribution license is granted by this package.
