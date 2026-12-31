# Batch only across known boundaries

## Context

A full year has over 31 million seconds. A closed mine can remain idle for nearly all of them. A jump across a thermal trip would overstate output.

## Decision

Skip a proven blocked or empty tail. Batch stable flows until the first quote, saturation, trip, service or rockfall. Reuse recurrent states only after all milestones, with no active job or cash-dependent cutting.

## Consequences

The engine falls back to single steps when the proof fails. The recurrence table holds at most 4,096 entries. The year fixture exercises both paths.

[Implementation](../../src/clock.js) · [Related code](../../tools/campaign.js)
