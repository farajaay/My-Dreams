import type { VaultId } from "@/lib/prefs/store";
import { updateVault } from "./store";

type Track = "lessons" | "journey";

/** Mark done (with the day) or undo. Progress measures learning only; it unlocks nothing. */
export async function setProgress(id: VaultId, track: Track, key: string, doneOn: string | null) {
  await updateVault(id, (doc) => {
    const next = { ...doc.learning[track] };
    if (doneOn) next[key] = doneOn;
    else delete next[key];
    return { ...doc, learning: { ...doc.learning, [track]: next } };
  });
}
