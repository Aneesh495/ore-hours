# Campaign methods and limitations

## Interval comparison

The deterministic generator runs seeds 0 through 199 with 500 intervals each. It alternates feed and shipping settings, refuels, changes layouts and buys equipment while material is in transit. Durations range from 1 to 32 seconds. The independent calculation advances one second at a time and transfers individual units. Every state is compared, including income, stock, cargo, heat, jobs, grade and history. The evidence stores a digest of each case and counts of the observed edge conditions. Verification reproduces all cases.

One early run failed at seed 0, interval 169. The reference let a slag unit free stock space during the same batch. The production model reserves space before processing any ore. After that correction the full comparison passed. The regression covers the failing interval.

## Paired runs

Each route starts with six hand turns, one raw sale and one motor. It uses the same 3,600-second horizon and the same observation schedule as its paired competitors. Each scenario varies the preset, capacity, cooling, power, travel time or decision cadence. The first 80 cases use the four unmodified presets and 20 cadence values. Nine further cohorts vary geology. The baseline contains 768 distinct configuration and cadence pairs per route.

The lab reports completion time to the first Deep Bell, rather than time to the next polling interval. Missing finishes receive the horizon for tempo calculations. The percentile selects the sorted value at floor of the fraction times the sample count. Standard deviation uses the full population. Stalls count consecutive decision windows with zero shipment growth, so a short pause inside a productive window can go unreported.

The first 16 matches per route also omit one purchase family at a time. Removing the drill family keeps the first motor. This intervention changes later spending, so it measures the strategy's sensitivity rather than the isolated causal value of an upgrade. The original policies skipped storage entirely. A zero omission effect for storage therefore says little about a player who holds stock.

The clean policy is fastest in these runs. Drift collects more cash at completion. The rail policy loses time when cooling falls behind. Prices now fall by 80 cents after 180 spot sales in a 120-second window. Contract sales use their own rate. Larger automated output can saturate the market. The cap on equipment and the year limit bound output.

## Evidence and bounds

The campaign stores timings from a monotonic clock, process peak resident memory, platform and source hashes. Those timings describe the generating machine. The verifier independently replays the full year, reconstructs 20 fixtures and checks seven rehashed mutations. The browser captures and release manifest cover the built file. The campaign includes no external player data.

The run is bounded by a 4,096-entry recurrence table, 512 history rows, 256 KiB saves, 32 MiB individual evidence files and a one-year simulation. Fresh install and packaging run on a time-limited GitHub runner. The local operator can cancel a campaign and repeat in a fresh directory. A partial output cannot satisfy the manifest.

The browser suite covers Chromium, Firefox and WebKit with network access blocked. WebKit's offline switch also blocks local files, so its test blocks HTTP and HTTPS routes explicitly. Each browser exercises the save and import flow, duplicate rejection, gamepad navigation, forecast comparison, both audio elements and an anonymous study report. The automated study output measures the report path only.

Chromium records 37 checkpoints from the live UI with a controlled wall clock. The verifier checks every action, wall timestamp, revision, displayed limit and full saved state against a separate unit simulation. Browser manifests cover the screenshots, reports and trace. The two HTML files are checked against the same build hashes at packaging.

The audio checks decode the embedded MP3 assets and measure duration, peak, RMS, clipping, near silence and the difference across the music loop boundary. The current preview has no blinded human sample. Physical controller compatibility and listening quality remain unverified. Source and history floors remain open.

[Workload](../tools/differential.js) · [Lab](../tools/balance.js) · [Fixtures](../tools/campaign.js) · [Checks](../tools/verify.js)
