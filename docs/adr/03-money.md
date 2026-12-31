# Use exact cents

## Context

A price earned once per tick can accumulate a rounding error after a year. Thousands of upgrades can make display precision a separate concern.

## Decision

Use BigInt cents and a typed JSON object. Keep physical units in checked integer ranges. Format large balances from decimal digits.

## Consequences

Money never passes through floating point in the ledger. The compact display truncates digits. The save and CLI report retain the exact value.

[Implementation](../../src/rules.js) · [Related code](../../test/save.test.js)
