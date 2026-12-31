// Standard gamepads expose left stick and D-pad, followed by the face buttons.
// Connect lazily. A browser can deny gamepad access on a local file.
const bindings = { 2: "sell", 9: "pause" };
function move(direction) {
  const buttons = Array.from(
    document.querySelectorAll("button:enabled"),
  ).filter((b) => b.getClientRects().length);
  const index = buttons.indexOf(document.activeElement);
  if (!buttons.length) return;
  const next =
    index < 0 ? 0 : (index + direction + buttons.length) % buttons.length;
  buttons[next].focus();
}
export function connectController(action, onUse) {
  let held = new Set();
  let padIndex = null;
  let navigating = false;
  return function poll() {
    let devices;
    try {
      devices = navigator.getGamepads?.() || [];
    } catch {
      return;
    }
    const pad = devices[padIndex] || Array.from(devices).find(Boolean);
    if (!pad || document.querySelector("dialog[open]")) {
      padIndex = null;
      held.clear();
      navigating = false;
      return;
    }
    if (pad.index !== padIndex) held.clear();
    padIndex = pad.index;
    const pressed = new Set();
    for (const [index, button] of pad.buttons.entries())
      if (button.pressed) pressed.add(index);
    const [x = 0, y = 0] = pad.axes || [];
    if (x < -0.65 || y < -0.65) pressed.add(12);
    if (x > 0.65 || y > 0.65) pressed.add(13);
    const edge = (n) => pressed.has(n) && !held.has(n);
    if (pressed.size) onUse();
    if (edge(12) || edge(14)) {
      move(-1);
      navigating = true;
    }
    if (edge(13) || edge(15)) {
      move(1);
      navigating = true;
    }
    if (edge(1)) {
      document.activeElement.blur();
      navigating = false;
    }
    if (edge(3)) document.querySelector("[data-page=office]").click();
    if (
      edge(0) &&
      navigating &&
      document.activeElement.matches("button:enabled")
    )
      document.activeElement.click();
    else if (edge(0)) action("crank");
    for (const n of [2, 9]) if (edge(n)) action(bindings[n]);
    held = pressed;
  };
}
