import { useSyncExternalStore } from "react";

// index.html sets the `dark` class from the OS theme before the first paint and keeps it in sync.
const root = document.documentElement;
function watch(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(root, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** Whether the page is in dark mode, for colors that live in JS (WebGL, gradients). */
export function useDark() {
  return useSyncExternalStore(watch, () => root.classList.contains("dark"));
}
