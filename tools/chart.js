import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "./provenance.js";
const colors = ["#f3bd65", "#62d4cd", "#ef8d69"];
export function chart(data) {
  const routes = Object.entries(data.byRoute);
  const labels = ["Clean room", "Return loop", "Drift tunnel"];
  const items = routes
    .map(([name, stats], i) => {
      const y = 105 + 80 * i;
      const width = (stats.p50 / 3600) * 500;
      return (
        '<text x="28" y="' +
        (y + 20) +
        '">' +
        labels[i] +
        "</text>" +
        '<rect x="175" y="' +
        y +
        '" width="' +
        width +
        '" height="28" fill="' +
        colors[i] +
        '" rx="3"/>' +
        '<text x="' +
        (190 + width) +
        '" y="' +
        (y + 20) +
        '">' +
        stats.p50 +
        "s</text>" +
        '<text x="175" y="' +
        (y + 50) +
        '" fill="#c9d4dd">p90 ' +
        stats.p90 +
        "s · σ " +
        stats.sd +
        "s · " +
        stats.finished +
        "/" +
        stats.sessions +
        " finished</text>"
      );
    })
    .join("");
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="390" viewBox="0 0 800 390" role="img" aria-label="Median time to Deep Bell by route">' +
    '<rect width="800" height="390" fill="#151e28"/><g fill="#fff3d7" font-family="system-ui,sans-serif" font-size="16">' +
    '<text x="28" y="44" font-size="25" font-weight="bold">Time to the Deep Bell</text>' +
    '<text x="28" y="72">768 paired scenarios per route · median elapsed seconds</text>' +
    items +
    '<text x="28" y="366" font-size="14" fill="#c9d4dd">All runs start with six manual turns and share a 3,600-second horizon.</text></g></svg>'
  );
}
export function writeChart(data) {
  writeFileSync(join(root, "balance.svg"), chart(data));
}
