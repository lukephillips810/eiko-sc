# Engineering decisions and failure boundaries

## Evidence before status

The scanner can establish that a component appears in a manifest or configuration. A successful connection needs stronger evidence. Separate status values prevent a polished map from implying credentials, connectivity or working runtime behavior that the scan did not observe.

## Isolated trials before shipping

Branch isolation makes alternatives reviewable and keeps the user's active checkout stable. It also introduces cleanup, comparison and provenance work: the trial must retain its source revision, result and cost even after losing branches are pruned. A passing process is not sufficient evidence that the intended product behavior improved.

## Versioned policy rather than implicit permission

The policy evaluator defaults to review-first. Scoped operation depends on an allowed category, passing trial, current source and complete usage evidence. Unknown maximum cost is rejected, not treated as zero. Daily change limits and a weekly spend bound are checked before approval.

Usage derives from dispatch receipts. Simulated receipts are excluded, duplicate identifiers are ignored and failed dispatched work still contributes to consumed resources. Mixed patches are conservatively classified rather than inheriting a narrow category from one harmless file. A receipt retains whether the owner or a saved policy supplied the decision basis.

## Decision memory over repeated rediscovery

Storing the attempted alternative, result, verdict and reason helps later agents avoid repeating a rejected change without new evidence. Release deduplication solves a related problem upstream: several announcements about one release should not become several independent upgrade proposals.

## Integration acceptance

The acceptance path follows one project revision through a relevant release, bounded trial, comparison, approval, shipped change and receipt. Stale source, incomplete cost evidence and revoked authority must stop that path. I use this end-to-end contract to connect the scanner, policy and frontier systems as the integrations develop.
