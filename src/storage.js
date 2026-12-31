import { parse, save, relation } from "./save.js";
import { requireRule } from "./rules.js";
const pointer = "ore-hours.head";
const slots = ["ore-hours.a", "ore-hours.b"];
export function restore(store) {
  const key = store.getItem(pointer);
  if (key === null) return { head: null, slot: null, recovered: false };
  requireRule(
    slots.includes(key),
    "SLOT",
    "Save pointer damaged. Import a backup.",
  );
  try {
    return { head: parse(store.getItem(key)), slot: key, recovered: false };
  } catch {
    const backup = slots.find((k) => k !== key);
    return {
      head: parse(store.getItem(backup)),
      slot: backup,
      recovered: true,
    };
  }
}
export function checkpoint(store, current, s, wall, id, parent = current.head) {
  const live = restore(store);
  requireRule(
    live.head?.hash === current.head?.hash && live.slot === current.slot,
    "CONFLICT",
    "Another tab changed this mine. Export a copy and reload.",
  );
  const slot = slots.find((k) => k !== current.slot);
  const text = save(s, Math.max(wall, live.head?.wall || 0), parent, id);
  store.setItem(slot, text);
  const head = parse(store.getItem(slot));
  requireRule(
    store.getItem(slot) === text,
    "WRITE",
    "Incomplete write. Previous checkpoint retained.",
  );
  store.setItem(pointer, slot);
  return { head, slot, recovered: false };
}
export function imported(current, text, replace = false) {
  const data = parse(text);
  const status = relation(current.head, data);
  requireRule(
    status === "new" || status === "next" || replace,
    "CONFLICT",
    "Save is " + status + ". Export your current shift before replacing it.",
  );
  return data;
}
