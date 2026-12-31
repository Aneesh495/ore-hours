# Ore Hours

A mining incremental game about the machine you overlooked. The drill can fill the bins faster than the rail can empty them. A new furnace can leave the motor short of power. The game shows what each upgrade would earn over the next minute.

[Download the offline game](https://github.com/Aneesh495/ore-hours/releases/download/v0.1.0-preview.2/Ore-Hours.html) · [Release and evidence](https://github.com/Aneesh495/ore-hours/releases/tag/v0.1.0-preview.2) · [Playtest build](https://github.com/Aneesh495/ore-hours/releases/download/v0.1.0-preview.2/Ore-Hours-Playtest.html)

![Copper Hollow with a hand-cranked drill, ore cart and furnace](assets/copper.webp)

## Play

Open the downloaded HTML file in Chrome, Firefox or a WebKit browser. Press Space six times, sell the ore for $12 and buy a motor. The screen, railway and furnace run automatically once the motor is installed. Use P to pause and S to sell raw ore. Switch on sound in the header.

Take contracts in Operations. Try closing the feed to see how the queue fills. Rebuild the line, reopen the feed and compare the forecast. Choose a charter after ringing the Deep Bell. Save & settings includes export, import, reduced motion and a challenge editor.

| Depth | Goal | Decision |
| --- | --- | --- |
| Copper Hollow | Sell or ship 30 units | Spend the first $12 on automation |
| Slate Crossing | Ship 60 bars | Hire a crew or rebuild the line |
| Ember Fault | Complete three orders | Research or send a survey party |
| Salt Vault | Return from two surveys | Pick a turbine, coolant pump or rich vein |
| Glass Reef | Ship 1,500 bars | Hold for a better quote or ship continuously |
| The Deep Bell | Ship 5,000 bars | Restart with a guild, merchant or steam charter |

Time away counts for up to 72 hours. Paused shifts stay paused. The game stores checkpoints in the browser and exports JSON for transfers. All trade uses in-game credits.

## Build from source

Use Node 24.21.0 and Git. The build produces one portable file in `dist/Ore-Hours.html`.

```sh
npm run bootstrap
npm run build
npm test
npm run demo
npm run acceptance
node node_modules/playwright-core/cli.js install firefox webkit
npm run browser:all
npm run verify
```

The browser suite uses Chrome or Chromium and the pinned Playwright Firefox and WebKit builds. Set `CHROME` to the executable if automatic discovery fails. The [operator runbook](docs/runbook.md) covers checkpoints, release verification and troubleshooting.

## A blocked furnace

The [operator demo](docs/walkthroughs/closed-feed.md) shuts the feed, restores the mine after 72 hours and switches to a clean room. The full line holds 73 units at restart. Within the next minute the furnace consumes 131 more units and ships 118 more bars. The limiting stage changes from the closed feed to the drill and rail.

The browser suite also executes the operator sequence through the actual game controls. It captures 37 saved checkpoints and independently replays them. The event engine can skip a blocked tail, batch a steady flow and apply repeated seasonal cycles. A separate implementation transfers one unit at a time. It checks the original command stream against the inventory, income and stage timeline. [Data contracts](docs/contracts.md) · [Architecture decisions](docs/decisions.md) · [Diagrams](docs/diagrams.md)

## Results

The preview compares 100,000 intervals spanning 1,648,616 simulated seconds. All matched, including fuel exhaustion, blocked conveyors and in-flight upgrades. The full-year fixture reached 31,536,000 seconds and shipped 94,796,997 bars. The verifier rejected seven altered records after the hashes were recomputed.

| Route | Finished | Median seconds | Standard deviation | Median cash at stop |
| --- | ---: | ---: | ---: | ---: |
| Clean room | 768/768 | 1,726 | 117.93 | $24,668.80 |
| Return loop | 768/768 | 2,130 | 120.04 | $25,294.70 |
| Drift tunnel | 768/768 | 2,273 | 112.55 | $27,696.60 |

The policies share starting resources and paired workloads. They differ in staff, research and investment. The fastest script leaves less cash than drift. The [methods](docs/methods.md) include upgrade omissions, stall measurement, limitations and the first failed oracle comparison.

The isolated playtest build records optional feedback locally. The [playtest guide](docs/playtest.md) covers the session and anonymous report. Blinded human playtesting, hardware controller checks, listening review and the flagship source and history requirements remain open.

[First shift](docs/walkthroughs/first-shift.md) · [Deep Bell](docs/walkthroughs/deep-bell.md) · [Custom challenges](docs/walkthroughs/challenges.md) · [Art and audio](docs/assets.md)
