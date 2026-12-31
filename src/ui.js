import { mine, act, advance } from "./mine.js";
import { save, resume, parse, relation } from "./save.js";
import { restore, checkpoint } from "./storage.js";
import { dollars, YEAR, encode } from "./rules.js";
import { render, el, initView } from "./view.js";
import { settings } from "./settings.js";
import { connectController } from "./controller.js";
import { playtest } from "./playtest.js";

const study = playtest();
let s = mine();
let current = { head: null, slot: null };
let id = crypto.randomUUID();
let wall = Date.now();
let warning = "";
let message = "";
let last = performance.now();
let dirty = true;
function resumeShift(data) {
  const next = structuredClone(data.s);
  const report = resume(next, data.wall, Date.now());
  s = next;
  wall = report.wall;
  id = data.id;
  message = report.rollback
    ? "Clock moved back. Offline credit paused."
    : report.seconds
      ? "Away " +
        report.seconds +
        "s · " +
        dollars(report.earned) +
        " earned" +
        (report.capped ? " · 72h cap" : "")
      : "";
  dirty = true;
  last = performance.now();
}
try {
  if (!study) current = restore(localStorage);
  if (current.head) resumeShift(current.head);
  if (current.recovered) message = "Recovered the previous valid checkpoint.";
} catch (error) {
  warning = error.message + " Export to keep this session.";
}
function persist(parent = current.head) {
  if (warning || !dirty || study) return;
  try {
    current = checkpoint(localStorage, current, s, wall, id, parent);
    dirty = false;
  } catch (error) {
    warning = error.message + " Export to keep this session.";
  }
}
function redraw() {
  study?.observe(s);
  render(s, warning || message);
}
function action(kind, arg) {
  try {
    if (
      kind === "prestige" &&
      !confirm("Reset the mine and keep badges with this charter?")
    )
      return;
    const before = s.mined;
    act(s, kind, arg);
    study?.observe(s, kind);
    message = "";
    dirty = true;
    wall = Math.max(wall, Date.now());
    if (kind === "crank") {
      const popup = el("popup");
      popup.textContent = "+" + (s.mined - before) + " ore";
      popup.classList.remove("strike");
      void popup.offsetWidth;
      popup.classList.add("strike");
      if (!el("music").paused) {
        el("effect").currentTime = 0;
        el("effect")
          .play()
          .catch(() => {
            message = "Effect playback unavailable.";
          });
      }
    }
    persist();
  } catch (error) {
    study?.failure();
    message = error.message;
  }
  redraw();
}
function select(page) {
  for (const node of document.querySelectorAll("nav button")) {
    node.setAttribute("aria-pressed", node.dataset.page === page);
  }
  el("shop").hidden = page !== "workshop";
  el("office").hidden = page !== "office";
  el("journal").hidden = page !== "journal";
  redraw();
}
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.page) select(button.dataset.page);
  if (button.dataset.act)
    action(
      button.dataset.act,
      button.id === "speed"
        ? s.speed === 4
          ? 1
          : s.speed * 2
        : button.dataset.arg || undefined,
    );
});
document.addEventListener("keydown", (event) => {
  if (
    document.querySelector("dialog[open]") ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  )
    return;
  if (
    event.code === "Space" &&
    event.target.closest("button") &&
    !event.target.closest("#crank")
  )
    return;
  const kind = { Space: "crank", KeyS: "sell", KeyP: "pause" }[event.code];
  if (kind) {
    event.preventDefault();
    if (!event.repeat || kind === "crank") action(kind);
  }
});
const controller = connectController(action, () => study?.controller());
el("sound").onclick = async () => {
  const music = el("music");
  try {
    if (music.paused) {
      music.volume = 0.25;
      await music.play();
    } else music.pause();
  } catch {
    message = "Audio unavailable.";
    redraw();
  }
  study?.observe(s);
  el("sound").textContent = music.paused ? "Sound off" : "Sound on";
  el("sound").setAttribute("aria-pressed", !music.paused);
};
if (!study)
  settings({
    start(config) {
      s = mine(config);
      id = crypto.randomUUID();
      wall = Date.now();
      last = performance.now();
      message = "";
      dirty = true;
      persist(null);
      select("workshop");
    },
    replace(body) {
      const data = parse(body);
      const status = relation(current.head, data);
      if (status === "duplicate")
        throw Error("Already loaded this checkpoint.");
      if (
        !confirm(
          "Import " +
            data.s.config.name +
            " · " +
            status +
            " revision " +
            data.revision +
            "? This replaces the current shift.",
        )
      )
        return;
      resumeShift(data);
      persist(data);
      el("options").close();
      select("workshop");
    },
    exportSave: () =>
      !dirty && current.head
        ? encode(current.head)
        : save(s, wall, current.head, id),
    info: () =>
      warning ||
      s.config.name +
        " · revision " +
        (current.head?.revision || 0) +
        " · up to 72 hours away",
  });
function time() {
  const now = performance.now();
  const elapsed = Math.floor((now - last) / 1000);
  if (!elapsed) return;
  last += elapsed * 1000;
  if (s.paused || s.time === YEAR || (study && !study.active)) return;
  if (elapsed > 10) {
    const report = resume(s, wall, Date.now());
    wall = report.wall;
    message = report.rollback
      ? "Clock moved back. Offline credit paused."
      : "Away " + report.seconds + "s · " + dollars(report.earned) + " earned";
  } else {
    advance(s, Math.min(YEAR - s.time, elapsed * s.speed));
    wall = Math.max(wall, Date.now());
    message = "";
  }
  dirty = true;
  persist();
  redraw();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) persist();
  else time();
});
window.addEventListener("pagehide", persist);
window.addEventListener("storage", (event) => {
  if (
    !study &&
    event.key === "ore-hours.head" &&
    event.newValue !== current.slot
  ) {
    warning = "Another tab saved this mine. Export a copy and reload.";
    redraw();
  }
});
initView();
persist();
redraw();
setInterval(time, 250);
setInterval(controller, 80);
