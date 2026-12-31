# Make a timed shift

Open Save & settings. Export your current save before starting a different shift. Select Last diesel or edit the fields. Try 12 bins, 6 power, 3 seconds of travel, 3 cooling, required diesel and a 600-ingot target in 1,200 seconds. Export the rules to share the same start.

```sh
node tools/cli.js play rail /path/to/ore-hours-rules.json
```

The tank starts with 120 powered seconds. Before it empties, buy 600 seconds of fuel in Operations. Servo rigs let the mine automatically refill whenever it can afford the next batch. An expired target remains visible while production continues. An overlong travel delay or a forbidden mix triggers a validation error before replacing the shift.

[Validation](../../src/challenge.js#L45) · [Editor](../../src/settings.js#L45) · [Diesel rules](../../src/mine.js#L240) · [Browser exercise](../../tools/browser.js)
