import { el } from "./view.js";
import { scenarios, standard, challenge } from "./challenge.js";
import { MAX_SAVE } from "./save.js";
import { requireRule } from "./rules.js";

export function download(name, body) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([body], { type: "application/json" }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const labels = {
  name: "Name",
  bins: "Ore capacity",
  power: "Power",
  delay: "Rail delay (s)",
  cooling: "Cooling",
  target: "Ingots",
  deadline: "Deadline (s, 0 for none)",
  brittle: "Double wear",
  sealed: "Lock feed open",
  fuel: "Require diesel",
};
function populate(config) {
  for (const key of Object.keys(labels)) {
    const input = el("rule-" + key);
    if (input.type === "checkbox") input.checked = config[key];
    else input.value = config[key];
  }
}
function collect() {
  const data = { version: standard.version };
  for (const key of Object.keys(labels)) {
    const field = el("rule-" + key);
    data[key] =
      field.type === "checkbox"
        ? field.checked
        : field.type === "number"
          ? field.valueAsNumber
          : field.value;
  }
  return challenge(data);
}
export function settings({ start, replace, exportSave, info }) {
  const notice = (msg) => (el("notice").textContent = msg);
  const run = (fn) => {
    try {
      fn();
    } catch (error) {
      notice(error.message);
    }
  };
  el("fields").innerHTML = Object.entries(labels)
    .map(([key, label]) => {
      const type =
        typeof standard[key] === "boolean"
          ? "checkbox"
          : typeof standard[key] === "number"
            ? "number"
            : "text";
      return (
        "<label>" +
        label +
        '<input id="rule-' +
        key +
        '" type="' +
        type +
        '" ' +
        (type === "checkbox" ? "" : "required") +
        "></label>"
      );
    })
    .join("");
  populate(standard);
  el("settings").onclick = () => {
    el("save-info").textContent = info();
    notice("");
    el("options").showModal();
  };
  el("motion").onclick = () => {
    const on = document.body.classList.toggle("reduce");
    el("motion").setAttribute("aria-pressed", on);
  };
  el("export").onclick = () =>
    run(() => download("ore-hours-save.json", exportSave()));
  el("import").onclick = () => el("upload").click();
  el("download-rule").onclick = () =>
    run(() =>
      download("ore-hours-rules.json", JSON.stringify(collect(), null, 2)),
    );
  el("load-rule").onclick = () => el("rule-file").click();
  for (const id of ["upload", "rule-file"]) {
    el(id).onchange = async (event) => {
      const file = event.target.files[0];
      if (!file) return;
      try {
        requireRule(file.size <= MAX_SAVE, "SIZE", "File too large.");
        const body = await file.text();
        if (id === "upload") replace(body);
        else {
          populate(challenge(JSON.parse(body)));
          notice("Rules loaded. Review them before starting.");
        }
      } catch (error) {
        notice(error.message);
      }
      event.target.value = "";
    };
  }
  function launch(config) {
    if (
      confirm(
        "Replace this shift with " +
          config.name +
          "? Export a save first to keep it.",
      )
    ) {
      start(config);
      el("options").close();
    }
  }
  for (const scenario of [standard, ...scenarios]) {
    const button = document.createElement("button");
    button.textContent = scenario.name;
    button.onclick = () => run(() => launch(scenario));
    el("scenarios").append(button);
  }
  el("editor").onsubmit = (event) => {
    event.preventDefault();
    run(() => launch(collect()));
  };
}
