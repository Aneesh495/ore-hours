# Reconstruct output from actions

## Context

A ledger with a valid digest can still show impossible production or an unearned stage. Reusing the engine for verification can mask its own mistakes.

## Decision

Keep a unit-at-a-time calculation with independent capacity, pricing, grade, job and action rules. Check every ledger row and final state.

## Consequences

Duplicated rules need deliberate updates. The first comparison exposed a stock reservation error in the reference. Seven altered records now exercise independent rejection.

[Implementation](../../tools/oracle.js) · [Related code](../../tools/replay.js)
