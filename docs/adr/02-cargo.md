# Preserve cars during a rebuild

## Context

A delay change can strand ore already on the track. Resizing an array by truncation loses the missing cars.

## Decision

Keep outstanding cars until delivery. A full front car stops the queue. When a route shortens, keep unloading until the active queue fits. Extend a longer route with empty cars.

## Consequences

An upgraded railway never teleports its first batch. A closed furnace eventually stops the motor as bins fill. The material audit includes every car.

[Implementation](../../src/mine.js) · [Related code](../../test/play.test.js)
