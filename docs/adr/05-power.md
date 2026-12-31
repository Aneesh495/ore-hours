# Reserve power for the kiln

## Context

An oversized motor can starve the furnace even when feed is waiting. Giving the kiln unconditional priority can also leave the motor idle on an empty line.

## Decision

Reserve one unit when the feed is open, the kiln has space and material is ready or arriving. Allocate the rest to cutting, then use leftover energy for melting.

## Consequences

An upgrade can add cost and heat with little throughput benefit. The lab measures this directly. The displayed power limit is a heuristic.

[Implementation](../../src/mine.js) · [Related code](../../src/forecast.js)
