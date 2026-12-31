import { el } from "./view.js";
import { download } from "./settings.js";

// The playtest build is a fresh session. Only coarse event counts and
// participant-selected answers leave the page, through a manual download.
export function playtest() {
  if (!document.body.hasAttribute("data-playtest")) return null;
  const session = {
    version: 1,
    build: document.body.dataset.playtest,
    actions: 0,
    errors: 0,
    firstMotorMs: null,
    firstShipmentMs: null,
    firstUpgradeMs: null,
    firstOrderMs: null,
    heardMusic: false,
    usedPad: false,
  };
  const panel = document.createElement("dialog");
  panel.innerHTML = `
 <form id="survey" method="dialog">
  <h2>First shift</h2>
  <p>Try to ship your first ingot automatically. Then change one part of the production line. Finish whenever you like.</p>
  <p>This session records elapsed times, action counts and your optional answers in memory. Download the report only if you want to share it. Your normal save stays separate.</p>
  <button type="button" id="begin">Start</button>
  <div id="feedback" hidden>
   <label>Finding the first shipment
    <select id="ease"><option>Skip</option><option>Easy</option><option>Some effort</option><option>Hard</option><option>Could not finish</option></select></label>
   <label>Did the upgrade change what you expected?
    <select id="clarity"><option>Skip</option><option>Yes</option><option>No</option><option>Unsure</option></select></label>
   <label>Sound
    <select id="audio-feedback"><option>Skip</option><option>Clear</option><option>Too quiet</option><option>Too loud</option><option>Clicks or gaps</option><option>No sound</option></select></label>
   <label>Controller
    <select id="pad-feedback"><option>Skip</option><option>Worked</option><option>Could not connect</option><option>Input problem</option></select></label>
   <div class="tools"><button type="button" id="report">Download report</button><button>Continue playing</button></div>
  </div>
 </form>`;
  document.body.append(panel);
  const finish = document.createElement("button");
  finish.textContent = "Finish test";
  finish.id = "finish-test";
  finish.onclick = () => panel.showModal();
  el("settings").replaceWith(finish);
  let start = null;
  const elapsed = () => Math.round(performance.now() - start);
  el("begin").onclick = () => {
    start = performance.now();
    el("begin").hidden = true;
    el("feedback").hidden = false;
    panel.close();
  };
  panel.addEventListener("cancel", (event) => {
    if (start === null) event.preventDefault();
  });
  el("report").onclick = () =>
    download(
      "ore-hours-feedback.json",
      JSON.stringify(
        {
          ...session,
          elapsedMs: elapsed(),
          ease: el("ease").value,
          clarity: el("clarity").value,
          sound: el("audio-feedback").value,
          controller: el("pad-feedback").value,
        },
        null,
        2,
      ),
    );
  panel.showModal();
  return {
    get active() {
      return start !== null;
    },
    observe(s, kind) {
      if (start === null) return;
      if (kind) session.actions++;
      if (kind === "buy" && s.level.drill) {
        if (session.firstMotorMs === null) session.firstMotorMs = elapsed();
        else if (session.firstUpgradeMs === null)
          session.firstUpgradeMs = elapsed();
      }
      if (s.shipped && session.firstShipmentMs === null)
        session.firstShipmentMs = elapsed();
      if (s.order && session.firstOrderMs === null)
        session.firstOrderMs = elapsed();
      if (!el("music").paused) session.heardMusic = true;
    },
    failure() {
      session.errors++;
    },
    controller() {
      session.usedPad = true;
    },
  };
}
