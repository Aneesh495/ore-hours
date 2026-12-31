import { capacity } from "./mine.js";
import { keys, price, equipment, dollars, stages, YEAR } from "./rules.js";
import {
  layouts,
  studies,
  orders,
  trips,
  programs,
  market,
  due,
  rewards,
} from "./operations.js";
import { bottleneck, upgrades } from "./forecast.js";
export const el = (id) => document.getElementById(id);
function text(id, value) {
  if (el(id).textContent !== value) el(id).textContent = value;
}
function draw(id, html) {
  const node = el(id);
  if (node.dataset.view === html) return;
  const focus = node.contains(document.activeElement)
    ? document.activeElement.dataset
    : null;
  const target = focus && [focus.act, focus.arg];
  node.innerHTML = html;
  node.dataset.view = html;
  if (target)
    Array.from(node.querySelectorAll("button"))
      .find(
        (button) =>
          button.dataset.act === target[0] && button.dataset.arg === target[1],
      )
      ?.focus({ preventScroll: true });
}
const safe = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const bar = (label, n, max) =>
  '<progress aria-label="' +
  label +
  '" value="' +
  n +
  '" max="' +
  max +
  '"></progress>';
const clock = (t) =>
  [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
function item(name, note, kind, arg, label, disabled = false, face = "") {
  return (
    '<div class="item">' +
    (face ? '<span class="face ' + face + '"></span>' : "") +
    "<div><b>" +
    name +
    "</b><small>" +
    note +
    '</small></div><button data-act="' +
    kind +
    '" data-arg="' +
    arg +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    label +
    "</button></div>"
  );
}
export function initView() {
  el("shop").innerHTML = keys
    .map((k) =>
      item(
        equipment[k].name + ' <span class="lv" id="lv-' + k + '"></span>',
        equipment[k].detail,
        "buy",
        k,
        "",
      ),
    )
    .join("");
  for (const k of keys)
    el("shop").querySelector('[data-arg="' + k + '"]').id = "buy-" + k;
  el("sparks").innerHTML = Array.from(
    { length: 14 },
    (_, i) =>
      '<i style="--dx:' +
      (i % 2 ? -1 : 1) * ((i % 6) + 1) * 14 +
      "px;--dy:" +
      (-20 - (i % 5) * 18) +
      "px;animation-delay:" +
      i * 50 +
      'ms"></i>',
  ).join("");
}
function workshop(s) {
  for (const k of keys) {
    const max = s.level[k] === equipment[k].max;
    const button = el("buy-" + k);
    text("lv-" + k, "Lv " + s.level[k]);
    text(button.id, max ? "Max" : dollars(price(s, k)));
    button.disabled = max;
    button.classList.toggle("ready", !max && s.cash >= price(s, k));
    button.setAttribute(
      "aria-label",
      equipment[k].name + " " + button.textContent,
    );
  }
}
function operations(s) {
  const locked = s.stage < 1;
  const crew = {
    solo: ["Solo", "Keep the base crew.", "$0"],
    miners: ["Miners", "+1 drill and +2 screen.", "$60"],
    robots: ["Robots", "+3 drill. Requires servo rigs.", "$300"],
  };
  let html = "<h3>Contracts</h3>";
  if (locked)
    html +=
      "<small>Reach Slate Crossing to hire crews, take contracts and rebuild.</small>";
  if (s.order)
    html +=
      "<p>" +
      orders[s.order.key].name +
      " · " +
      s.order.remaining +
      " left · " +
      (s.order.deadline - s.time) +
      "s</p>";
  for (const [key, order] of Object.entries(orders)) {
    html += item(
      order.name,
      order.amount +
        " ingots · " +
        order.seconds +
        "s · " +
        dollars(order.rate) +
        "/bar",
      "order",
      key,
      "Accept",
      locked || !!s.order || (key === "glass" && s.stage < 3),
      key,
    );
  }
  html += "<h3>Layout · " + layouts[s.layout].name + "</h3>";
  for (const [key, layout] of Object.entries(layouts)) {
    const active = key === s.layout;
    html += item(
      layout.name,
      layout.note,
      "layout",
      key,
      active ? "Active" : "$40",
      active || locked,
    );
  }
  html += "<h3>Crew</h3>";
  for (const [key, [name, note, cost]] of Object.entries(crew)) {
    const active = s.crew === key;
    html += item(
      name,
      note,
      "crew",
      key,
      active ? "Active" : cost,
      active ||
        locked ||
        (key === "robots" && !s.research.includes("robotics")),
    );
  }
  html += "<h3>Power &amp; maintenance</h3>";
  html += item(
    "Diesel",
    "+4 power · burns 1 fuel/s",
    "diesel",
    "",
    s.diesel ? "On" : "Off",
    s.config.fuel,
  );
  html += item(
    "Refuel",
    s.fuel + " / 3,600 · +600 fuel",
    "fuel",
    "",
    "$60",
    s.fuel === 3600,
  );
  html += item(
    "Auto refill",
    "Buy fuel when empty. Requires servo rigs.",
    "refill",
    "",
    s.refill ? "On" : "Off",
    !s.research.includes("robotics"),
  );
  html += item(
    "Service",
    "Reset wear. Stop for 3s.",
    "repair",
    "",
    "$12",
    s.wear < 30,
  );
  html += item(
    "Broker",
    "Hold stock for $6 or more. Unlock at Glass Reef.",
    "broker",
    "",
    s.broker ? "On" : "Off",
    s.stage < 4,
  );
  html += "<h3>Expeditions · Ember Fault</h3>";
  if (s.expedition)
    html +=
      "<p>" +
      trips[s.expedition.key].name +
      " · " +
      (s.expedition.arrival - s.time) +
      "s left</p>";
  for (const [key, trip] of Object.entries(trips)) {
    const done = s.discoveries.includes(key);
    const duration = trip.duration / (s.research.includes("routes") ? 2 : 1);
    html += item(
      trip.name,
      trip.note + " " + duration + "s",
      "trip",
      key,
      done ? "Mapped" : dollars(trip.price),
      done || s.stage < 2 || !!s.expedition,
    );
  }
  html += "<h3>Research · Ember Fault</h3>";
  for (const [key, study] of Object.entries(studies)) {
    const done = s.research.includes(key);
    html += item(
      study.name,
      study.note,
      "study",
      key,
      done ? "Learned" : dollars(study.cost),
      done || s.stage < 2,
    );
  }
  draw("office", html);
}
function journal(s) {
  const badges = [...new Set([...s.badges, ...rewards(s)])];
  let html =
    "<h3>" +
    s.config.name +
    " · " +
    s.prestige +
    ' resets</h3><div class="badge">' +
    badges.map((b) => "<span>" + safe(b) + "</span>").join("") +
    "</div>";
  html +=
    "<p>" +
    s.mined +
    " mined · " +
    s.melted +
    " melted · " +
    s.waste +
    " slag · " +
    s.rich +
    " rich · " +
    s.shipped +
    " shipped</p>";
  html +=
    "<p>" + dollars(s.income) + " earned · " + dollars(s.spent) + " spent</p>";
  html += "<h3>Depth map</h3>";
  html += stages
    .map(
      (stage, i) =>
        '<div class="item"><b>' +
        stage.name +
        "</b><small>" +
        (s.stage >= i ? stage.depth + " m" : stage.objective) +
        "</small></div>",
    )
    .join("");
  html +=
    "<h3>Charters</h3><small>Reach the Deep Bell to restart with badges and a new perk.</small>";
  for (const [key, program] of Object.entries(programs)) {
    html += item(
      program.name,
      program.note,
      "prestige",
      key,
      "Reset",
      s.finished === null,
    );
  }
  html += '<h3>Build history</h3><ol class="log">';
  const names = {
    ...layouts,
    ...orders,
    ...studies,
    ...trips,
    ...equipment,
    ...programs,
  };
  html += s.history
    .slice(-80)
    .reverse()
    .map(
      ([t, k, v]) =>
        "<li><time>" +
        clock(t) +
        "</time>" +
        safe(k) +
        " " +
        safe(k === "stage" ? stages[v]?.name : names[v]?.name || v || "") +
        "</li>",
    )
    .join("");
  draw("journal", html + "</ol>");
}
function pipeline(s, c) {
  text("limit", "Limit · " + bottleneck(s));
  const values = [
    s.raw,
    s.sorted,
    s.transit.reduce((a, b) => a + b, 0),
    s.feed,
    s.stock,
  ];
  const limits = [c.bin, c.bin, c.rail * s.transit.length, c.bin, c.bin];
  const rates = [c.drill, c.sorter, c.rail, c.kiln];
  const names = ["Drill", "Screen", "Rail", "Furnace", "Shipping"];
  draw(
    "line",
    names
      .map(
        (name, i) =>
          "<div>" +
          name +
          "<b>" +
          values[i] +
          "</b>" +
          bar(name, values[i], limits[i]) +
          "<small>" +
          (i === 0 && !c.drill
            ? "Manual"
            : s.last[i] + (i < 4 ? " / " + rates[i] : "") + "/s") +
          "</small></div>",
      )
      .join(""),
  );
  text(
    "market",
    dollars(BigInt(market(s).price)) +
      " / ingot" +
      (s.spot >= 180 ? " · glut" : ""),
  );
  el("market").title =
    "After 180 spot sales this window, the price drops by 80¢. Next quote in " +
    (120 - (s.time % 120)) +
    "s.";
  text("feed", s.open ? "Close feed" : "Open feed");
  el("feed").disabled = s.config.sealed;
  text("ship", s.auto ? "Auto ship on" : "Auto ship off");
  el("dispatch").disabled = !s.stock;
  const used = s.last[0] + s.last[3];
  draw(
    "meters",
    "<div><small>Power " +
      used +
      "/" +
      c.power +
      "</small>" +
      bar("Power", used, c.power) +
      "</div>" +
      '<div class="' +
      (s.heat > 75 ? "hot" : "") +
      '"><small>Heat ' +
      s.heat +
      "% · −" +
      c.cooling +
      "/s</small>" +
      bar("Heat", s.heat, 100) +
      "</div>" +
      "<div><small>Wear " +
      s.wear +
      "/360</small>" +
      bar("Wear", s.wear, 360) +
      "</div>",
  );
}
function change(n) {
  return (n < 0n ? "−" : n > 0n ? "+" : "") + dollars(n < 0n ? -n : n);
}
function forecast(s) {
  const { base, options } = upgrades(s);
  const choice = options[0];
  const hint =
    choice?.gain > 0n
      ? equipment[choice.key].name +
        " adds " +
        dollars(choice.gain) +
        " before cost"
      : s.open
        ? s.level.drill
          ? "No affordable upgrade raises income."
          : "Buy a motor to automate the line."
        : "Open the feed to resume production.";
  draw(
    "forecast",
    "<div><b>" +
      (s.paused ? "After resuming" : "Next minute") +
      "</b><small>" +
      base.bars +
      " ingots · " +
      change(base.net) +
      " net</small></div><div><strong>Upgrade forecast</strong><small>" +
      hint +
      "</small></div>",
  );
  el("comparison").hidden = !options.length;
  if (options.length) {
    const peak = Math.max(
      1,
      base.bars,
      ...options.map((o) => o.bars + base.bars),
    );
    const items = options
      .map((o) => {
        const total = base.bars + o.bars;
        return (
          '<div class="estimate"><b>' +
          equipment[o.key].name +
          "</b><span>" +
          total +
          " ingots</span>" +
          bar(equipment[o.key].name + " shipments", total, peak) +
          "<small>" +
          change(o.netChange) +
          " after cost · " +
          o.limit +
          "</small></div>"
        );
      })
      .join("");
    draw(
      "options-list",
      "<p>Projected shipments in 60 seconds. The cash change compares buying now with keeping your current line.</p>" +
        '<div class="estimate"><b>Current line</b><span>' +
        base.bars +
        " ingots</span>" +
        bar("Current shipments", base.bars, peak) +
        "<small>" +
        base.limit +
        "</small></div>" +
        items,
    );
  }
}
export function render(s, message) {
  const c = capacity(s);
  const stage = stages[s.stage];
  text("cash", dollars(s.cash));
  text(
    "rate",
    s.shipped + (s.shipped === 1 ? " ingot shipped" : " ingots shipped"),
  );
  text("pause", s.paused ? "Resume" : "Pause");
  text("speed", s.speed + "×");
  text("sell", "Sell " + s.raw + " ore · " + dollars(BigInt(s.raw) * 200n));
  text("place", stage.name);
  text("depth", stage.depth + " m · " + market(s).season);
  text("shift", clock(s.time) + (s.paused ? " · Paused" : ""));
  const scene = document.querySelector(".scene");
  scene.dataset.stage = s.stage;
  scene.dataset.running = !s.paused && s.last[0] > 0;
  scene.dataset.closed = !s.open;
  const n = due(s);
  const target = s.config.deadline
    ? " · " +
      (s.result === -1
        ? "Time up"
        : s.result !== null
          ? "Cleared"
          : s.config.target + " bars by " + clock(s.config.deadline))
    : s.config.target !== 5000
      ? " · " +
        (s.result !== null ? "Cleared" : s.config.target + " bar target")
      : "";
  draw(
    "goal",
    '<div class="row"><b>' +
      (s.finished !== null ? "Deep Bell rang" : stage.objective) +
      "</b><span>" +
      Math.min(stage.goal, n) +
      " / " +
      stage.goal +
      "</span></div>" +
      bar("Stage", n, stage.goal) +
      "<small>" +
      layouts[s.layout].name +
      " · " +
      c.delay +
      "s rail" +
      target +
      "</small>",
  );
  const tip =
    s.time === YEAR
      ? "Year limit reached. Export the shift or start another."
      : !s.level.drill
        ? s.cash >= 1200n
          ? "Buy the motor drill in the workshop."
          : "Crank 6 times and sell the ore to buy a motor."
        : s.diesel && !s.fuel
          ? "Out of diesel. Refuel in Operations."
          : s.stage === 1 && !s.order
            ? "Take a contract in Operations. The toolsmith needs 24 bars."
            : s.stage === 2 && !s.expedition
              ? "Send a survey party from Operations."
              : s.stage === 3 && !s.expedition
                ? "Map a second site in Operations."
                : s.finished !== null
                  ? "Choose a charter in Logbook to start a new shift."
                  : s.order
                    ? orders[s.order.key].name +
                      " · " +
                      s.order.remaining +
                      " ingots left."
                    : s.expedition
                      ? trips[s.expedition.key].name +
                        " · " +
                        (s.expedition.arrival - s.time) +
                        "s to return."
                      : "Every " +
                        c.slag +
                        "th melt becomes slag. Every " +
                        c.grade +
                        "th ingot earns a rich-grade bonus.";
  const hint = message || tip;
  if (el("status").textContent !== hint) {
    const portrait = document.createElement("span");
    portrait.className = "face pip";
    el("status").replaceChildren(portrait, hint);
  }
  pipeline(s, c);
  workshop(s);
  if (!el("office").hidden) operations(s);
  if (!el("journal").hidden) journal(s);
  forecast(s);
}
