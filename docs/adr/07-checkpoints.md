# Commit a slot after readback

## Context

A failed autosave can replace the only valid record. Another tab can be working from an earlier copy.

## Decision

Alternate slots. Compare the active fingerprint, write the inactive record, parse it again, then move the pointer. Keep a parent hash and revision in the envelope.

## Consequences

A failed pointer write leaves the prior head usable. A stale tab gets an export warning. Local storage lacks cross-device locking. Imports require an explicit choice.

[Implementation](../../src/storage.js) · [Related code](../../test/save.test.js)
