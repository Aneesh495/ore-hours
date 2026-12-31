# Pair policies on identical starting conditions

## Context

A strategy might appear faster because it received a shorter track or a more generous power supply. Repeating identical scenarios can hide that dependence.

## Decision

Run all three policies on each of 768 configuration and cadence pairs. Keep identical initial cash and a common horizon. Remove one purchase category on a matched subset.

## Consequences

The comparison captures a bounded set of scripted behaviors. Equal starting budgets permit different spend paths. An omission also changes the timing of subsequent purchases.

[Implementation](../../tools/balance.js) · [Related code](../../tools/strategy.js)
