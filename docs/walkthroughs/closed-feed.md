# Restart a backed-up line

Run this from the repository root with a fresh output path.

```sh
LEDGER=dist/closed.json npm run demo
node tools/cli.js replay dist/closed.json
```

The demo runs the rail policy for 100 simulated seconds. It closes the feed, encodes a save, resumes 72 hours later, builds a clean room, reopens the feed and advances 60 seconds. The offline period includes a survey return and enough time for the line to back up.

| Reading | Closed | Reopened |
| --- | ---: | ---: |
| Elapsed seconds | 259,300 | 259,360 |
| Mined | 248 | 348 |
| Raw sales | 6 | 6 |
| Remaining ore | 73 | 42 |
| Consumed | 169 | 300 |
| Slag | 33 | 46 |
| Shipped | 136 | 254 |
| Cash | $207.00 | $764.60 |

The closed line balances at 6 + 73 + 169 = 248. After reopening, 6 + 42 + 300 = 348. The extra 131 consumed units yield 118 bars and 13 slag. Both engines identify the closed feed first and a drill and rail tie at the end.

[Operator sequence](../../tools/ledger.js#L52) · [Unit replay](../../tools/replay.js) · [Regression](../../test/ledger.test.js)
