import { build } from "esbuild";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
const text = (path) => readFileSync(path, "utf8");
const data = (path, mime) =>
  "data:" + mime + ";base64," + readFileSync(path).toString("base64");
const result = await build({
  entryPoints: ["src/ui.js"],
  bundle: true,
  format: "iife",
  write: false,
  target: "es2022",
});
const html = text("src/game.html")
  .replace("/* CSS */", () => text("src/game.css"))
  .replace("/* GAME */", () => result.outputFiles[0].text)
  .replaceAll("assets/copper.webp", () =>
    data("assets/copper.webp", "image/webp"),
  )
  .replaceAll("assets/crew.webp", () => data("assets/crew.webp", "image/webp"))
  .replaceAll("assets/crank.mp3", () => data("assets/crank.mp3", "audio/mpeg"))
  .replaceAll("assets/shift.mp3", () => data("assets/shift.mp3", "audio/mpeg"));
mkdirSync("dist", { recursive: true });
writeFileSync("dist/Ore-Hours.html", html);
const version = JSON.parse(text("package.json")).version;
writeFileSync(
  "dist/Ore-Hours-Playtest.html",
  html.replace("<body>", '<body data-playtest="' + version + '">'),
);
console.log("Built dist/Ore-Hours.html and dist/Ore-Hours-Playtest.html");
