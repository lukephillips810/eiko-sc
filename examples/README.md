# Bounded policy and usage evaluation

Evaluates trial, source freshness, category and budget gates; derives UTC-day/rolling-week usage from deduplicated dispatch receipts.

## Run

From this directory, use Node.js 24+ and run `node --test test.mjs`. No packages or network needed.

## Adaptation

policy.ts. Retained the pure policy and receipt-usage functions. Removed patch classification and package/lockfile analysis.

All test inputs are synthetic.

## Scope

Typed inputs are expected. This does not reserve budget atomically, authorize a real service action or validate arbitrary JavaScript objects. Receipt identities are synthetic.
