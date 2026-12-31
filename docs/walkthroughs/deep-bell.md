# A first charter

Take a toolsmith contract in Slate Crossing. The first 24 ingots deliver automatically, even when spot shipping is off. Reach 60 shipments, finish three orders and map two sites. The return loop trades delivery delay for rail capacity and cooling. The clean room halves the rate of slag and the drift charges for each cut.

```sh
node tools/cli.js play heat
node tools/cli.js play rail
node tools/cli.js play feed
```

At 5,000 ingots in the final stage, choose a charter in Logbook. The guild starts with a motor and doubles hand output. The merchant starts with cash and a higher spot quote. Steam adds power and cooling. Each reset carries earned badges and clears the shift ledger.

[Strategy scripts](../../tools/strategy.js) · [Stage rules](../../src/operations.js#L73) · [Charter reset](../../src/mine.js#L122) · [Play tests](../../test/play.test.js)
