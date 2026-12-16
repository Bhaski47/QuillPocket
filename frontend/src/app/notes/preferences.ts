import { useSyncExternalStore } from "react";

export const options = {
  view: { grid: "Grid", list: "List" },
  sort: {
    MODIFIED: "Recently modified",
    CREATED: "Recently created",
    OLDEST: "Oldest first",
    TITLE: "Alphabetical",
  },
  density: { normal: "Comfortable", compact: "Compact" },
  font: { medium: "Medium", small: "Small", large: "Large" },
  width: { standard: "Standard", wide: "Wide" },
};
export const labels = {
  view: "Default view",
  sort: "Sort order",
  density: "Spacing",
  font: "Editor text size",
  width: "Editor width",
};
type Key = keyof typeof options;
type Prefs = Record<Key, string>;
const defaults: Prefs = {
  view: "grid",
  sort: "MODIFIED",
  density: "normal",
  font: "medium",
  width: "standard",
};
const key = "notequick.notes.preferences";
let current = defaults;
let raw: string | null = null;
function snapshot() {
  try {
    const value = localStorage.getItem(key);
    if (value !== raw) {
      const stored = JSON.parse(value || "{}");
      current = { ...defaults };
      for (const k of Object.keys(options) as Key[])
        if (Object.hasOwn(options[k], stored[k])) current[k] = stored[k];
      raw = value;
    }
  } catch {}
  return current;
}
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(key, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(key, callback);
  };
}
function update(field: Key, value: string) {
  current = { ...snapshot(), [field]: value };
  try {
    localStorage.setItem(key, JSON.stringify(current));
  } catch {}
  window.dispatchEvent(new Event(key));
}
export function usePreferences() {
  return [
    useSyncExternalStore(subscribe, snapshot, () => defaults),
    update,
  ] as const;
}
