import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const root = "docs/diagrams";
for (const name of readdirSync(root).filter((n) => n.endsWith(".dot"))) {
  const input = join(root, name);
  const output = input.replace(/\.dot$/, ".svg");
  const svg = execFileSync("dot", ["-Tsvg", input], { encoding: "utf8" });
  if (process.argv.includes("--check")) {
    if (svg !== readFileSync(output, "utf8"))
      throw Error("Stale diagram " + name);
  } else writeFileSync(output, svg);
}
