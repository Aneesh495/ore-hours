import { mine, act, advance, capacity } from "./mine.js";
import { keys, price, equipment, dollars } from "./rules.js";
import { save, read } from "./save.js";
const el = (id) => document.getElementById(id);
let s = mine();
try {
  const saved = localStorage.getItem("ore-hours");
  if (saved) s = read(saved, Date.now());
} catch (error) {
  el("status").textContent = error.message;
}
el("shop").innerHTML = keys
  .map(
    (k) =>
      '<div class="item"><div><b>' +
      equipment[k].name +
      '</b> <span id="lv-' +
      k +
      '"></span><small>' +
      equipment[k].detail +
      '</small></div><button data-act="buy" data-arg="' +
      k +
      '" id="buy-' +
      k +
      '"></button></div>',
  )
  .join("");
function render() {
  el("cash").textContent = dollars(s.cash);
  el("sell").textContent =
    "Sell " + s.raw + " ore · " + dollars(BigInt(s.raw) * 200n);
  el("pause").textContent = s.paused ? "Resume" : "Pause";
  el("speed").textContent = s.speed + "×";
  el("ship").textContent = s.auto ? "Auto ship on" : "Auto ship off";
  el("feed").textContent = s.open ? "Close feed" : "Open feed";
  const c = capacity(s);
  el("line").innerHTML = ["Ore", "Sorted", "In transit", "Feed", "Ingots"]
    .map(
      (name, i) =>
        "<div>" +
        name +
        "<b>" +
        [
          s.raw,
          s.sorted,
          s.transit.reduce((a, b) => a + b, 0),
          s.feed,
          s.stock,
        ][i] +
        "</b><small>" +
        s.last[i] +
        "/s</small></div>",
    )
    .join("");
  for (const k of keys) {
    el("lv-" + k).textContent = "Lv " + s.level[k];
    el("buy-" + k).textContent = dollars(price(s, k));
    el("buy-" + k).classList.toggle("ready", s.cash >= price(s, k));
  }
  if (!s.level.drill)
    el("status").textContent =
      "Crank 6 times and sell the ore to buy your first motor.";
}
function persist() {
  try {
    localStorage.setItem("ore-hours", save(s, Date.now()));
  } catch {
    el("status").textContent = "Storage unavailable.";
  }
}
function action(kind, arg) {
  try {
    act(s, kind, arg);
    el("status").textContent = "";
    if (kind === "crank" && !el("music").paused) {
      el("effect").currentTime = 0;
      el("effect").play();
    }
    render();
    persist();
  } catch (error) {
    el("status").textContent = error.message;
  }
}
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-act]");
  if (button)
    action(
      button.dataset.act,
      button.id === "speed"
        ? (s.speed % 4) + 1 + (s.speed === 2 ? 1 : 0)
        : button.dataset.arg,
    );
});
document.addEventListener("keydown", (event) => {
  if (event.code === "Space" && !event.target.closest("button")) {
    event.preventDefault();
    action("crank");
  }
});
el("sound").onclick = () => {
  const music = el("music");
  if (music.paused) {
    music.volume = 0.25;
    music.play();
  } else music.pause();
  el("sound").textContent = music.paused ? "Sound off" : "Sound on";
  el("sound").setAttribute("aria-pressed", !music.paused);
};
setInterval(() => {
  advance(s, s.speed);
  render();
  persist();
}, 1000);
render();
