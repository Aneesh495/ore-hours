# Model and data contracts

## State and time

The game uses version 1 of the save and challenge formats. The engine accepts whole simulated seconds from zero through 31,536,000 per run. UI speed multiplies active seconds by 1, 2 or 4. Offline credit uses the elapsed wall interval once, capped at 259,200 seconds. Pause suppresses both. A backwards clock awards zero and keeps the highest wall timestamp.

A tick starts with due order expirations and survey arrivals. Price and season use the starting second. The motor cuts, the screen sorts and the leading car unloads. If blocked, the track stops. The furnace reserves stock room before separating slag. It processes the available feed, updates heat and wear, then ships contract units before remaining spot stock. Progress is checked after shipment. Orders use half-open deadlines.

### Invariants

```text
mined     = raw + sold + screened
screened  = sorted + hauled
hauled    = sum(cars) + feed + melted
melted    = slag + bars
bars      = shipped + stock
income    = cash + spent
```

Rich bars are a subset of bars. The bonus is paid at smelting. Each bin has an independent cap. The conveyor stores a bounded list of in-flight amounts. The clock and physical counters use safe integers. Credits are BigInt cents encoded as an object with a single decimal string field named `$cents`. Saves admit up to 49 digits per amount. Prices double per upgrade until the level cap.

## Challenges

```json
{"version":1,"name":"Long haul","bins":20,"power":4,"delay":8,"cooling":3,"fuel":false,"brittle":false,"sealed":true,"target":1200,"deadline":2400}
```

Every field is required. The name is 1 to 30 ASCII letters, digits, spaces or hyphens and starts with a letter or digit. Bins range from 6 to 100, power from 2 to 16, delay from 1 to 10, cooling from 1 to 12 and target from 30 to 50,000. Deadline is zero for unlimited or at most 86,400 seconds. Fuel requires diesel, brittle doubles wear and sealed locks the feed open. The editor rejects brittle diesel with cooling of one.

## Checkpoints

The envelope contains `version`, `wall` in epoch milliseconds, `id`, `revision`, `parent`, `s` and `hash`. The checksum covers the serialized envelope before the hash field. It catches accidental corruption. Use ledger replay to check economic claims. Files are limited to 256 KiB by the file picker and 262,144 code units by the parser. Build history retains 512 entries.

## Ledger

A trace holds the original configuration, rows and final state. Commands use `[startTime, action, argument]`. Advancement takes seconds. Offline takes a pair of wall times. Each row contains the resulting clock, inventory, spending, income, progression and estimated limit. The independent verifier starts from an empty mine and compares observations row by row. Ordinary saves contain a bounded build map and cannot reconstruct every elapsed interval.

[Engine](../src/mine.js) · [Save parser](../src/save.js) · [Challenge schema](../src/challenge.js) · [Oracle](../tools/oracle.js)
