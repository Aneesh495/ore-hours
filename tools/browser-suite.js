import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { root, manifest, sha } from "./provenance.js";
import { browserFiles, engines } from "./browser-proof.js";

const path = process.argv[2] || "dist/Ore-Hours.html";
for (const engine of engines) {
  execFileSync(process.execPath, ["tools/browser.js", path], {
    env: { ...process.env, BROWSER: engine, SHOTS: root },
    stdio: "inherit",
    timeout: 120000,
  });
}
const bundle = {
  game: sha(path),
  playtest: sha(path.replace(/Ore-Hours\.html$/, "Ore-Hours-Playtest.html")),
  files: manifest(browserFiles()),
};
writeFileSync(
  join(root, "browser-manifest.json"),
  JSON.stringify(bundle) + "\n",
);
