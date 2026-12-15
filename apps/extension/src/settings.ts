import { atomWithStorage } from "jotai/utils";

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
