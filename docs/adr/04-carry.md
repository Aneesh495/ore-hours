# Keep grade and slag remainders

## Context

Rounding every batch independently makes a large furnace produce more valuable metal than an equivalent series of small batches.

## Decision

Carry unused fractions in integer counters. Rebase the counter on a change of layout or vein. Count rich bars as a subset of output.

## Consequences

The same ore gets the same grade mix regardless of batching. Changing the divisor rounds down the new fractional progress once.

[Implementation](../../src/mine.js) · [Related code](../../src/operations.js)
