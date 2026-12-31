import { mine, act, advance, audit } from "../src/mine.js";
import { encode } from "../src/rules.js";
const s = mine();
for (let i = 0; i < 6; i++) act(s, "crank");
act(s, "sell");
act(s, "buy", "drill");
advance(s, 60);
audit(s);
console.log(encode(s));
