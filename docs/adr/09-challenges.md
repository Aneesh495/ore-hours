# Validate authored rules before play

## Context

A malformed challenge can set a negative bin, impossible travel time or an unsupported combination of fuel and cooling.

## Decision

Require a closed versioned schema with bounded integer options. Reject the brittle diesel mix with minimal cooling and reject deadlines below the travel and throughput bound.

## Consequences

Invalid files never replace the active shift. The deadline check is a feasibility screen. Human difficulty still depends on the production plan.

[Implementation](../../src/challenge.js) · [Related code](../../src/settings.js)
