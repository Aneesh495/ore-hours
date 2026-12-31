# Run on integer seconds

## Context

A browser timer can miss a callback during a long frame. Processing one unit of production per callback would tie wages to frame rate.

## Decision

The browser accumulates elapsed monotonic time. The engine takes whole simulated seconds and resolves jobs before allocating power. Offline time uses the saved wall clock and a separate cap.

## Consequences

Changing speed changes how many seconds the engine advances. Each simulation step still has one ordering. A command between calls only affects subsequent steps.

[Implementation](../../src/ui.js) · [Related code](../../src/mine.js)
