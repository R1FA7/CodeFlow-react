import { useSyncExternalStore } from "react";

// index.html sets data-theme before the first paint, so the page never flashes.
const listeners = new Set();
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const read = () => document.documentElement.dataset.theme || "light";

export const useTheme = () => {
  const theme = useSyncExternalStore(subscribe, read, () => "light");
  const toggle = () => {
    const next = read() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // The choice just won't be remembered.
    }
    listeners.forEach((fn) => fn());
  };
  return { theme, toggle };
};
