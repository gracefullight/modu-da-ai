import { useAtom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import { useSyncExternalStore } from "react";

// Before this setting moved to the settings dialog it lived inside the split layout. Read it once
// so an earlier choice survives the move.
function legacySync() {
  try {
    const v = JSON.parse(localStorage.getItem("modu.split.v1") || "{}").sync;
    return typeof v === "boolean" ? v : true;
  } catch {
    return true;
  }
}

/** Scrolling one answer pane moves the others to the same turn. */
export const syncScrollAtom = atomWithStorage("modu.sync.v1", legacySync(), undefined, {
  getOnInit: true,
});

export type Theme = "system" | "light" | "dark";

/** "system" follows the OS. Stored as the plain `theme` value older versions wrote; system removes it. */
export const themeAtom = atomWithStorage<Theme>(
  "theme",
  "system",
  {
    getItem: (key, initial) => {
      const v = localStorage.getItem(key);
      return v === "light" || v === "dark" ? v : initial;
    },
    setItem: (key, v) => {
      if (v === "system") localStorage.removeItem(key);
      else localStorage.setItem(key, v);
    },
    removeItem: (key) => localStorage.removeItem(key),
  },
  { getOnInit: true },
);

const darkQuery = matchMedia("(prefers-color-scheme: dark)");
const systemDark = (notify: () => void) => {
  darkQuery.addEventListener("change", notify);
  return () => darkQuery.removeEventListener("change", notify);
};

/** Whether the page should render dark right now, following the OS while the theme is "system". */
export function useDark() {
  const [theme] = useAtom(themeAtom);
  const system = useSyncExternalStore(systemDark, () => darkQuery.matches);
  return theme === "system" ? system : theme === "dark";
}
