import * as worstCase from "#lib/dev/worst-case";
import { useAtom } from "jotai";
import { atomWithStorage } from "jotai/utils";

export interface SavedEntry {
  id: number;
  kind: "artist" | "album" | "track";
  title: string;
  subtitle?: string;
  artwork?: string;
  savedAt: number;
}

const createSavedAtom = (key: string, initial: SavedEntry[]) =>
  atomWithStorage<SavedEntry[]>(key, initial, undefined, { getOnInit: true });

const savedEntriesAtom = createSavedAtom("saved-for-later", []);

// dev only: ?data=worst and the other modes each keep their own list, see #lib/dev/worst-case
const savedAtom = () =>
  import.meta.env.DEV
    ? worstCase.savedAtomFor(savedEntriesAtom, createSavedAtom)
    : savedEntriesAtom;

export function useSavedEntries() {
  const [entries, setEntries] = useAtom(savedAtom());

  const newestFirst = [...entries].sort((a, b) => b.savedAt - a.savedAt);

  function remove(id: number) {
    setEntries((previous) => previous.filter((entry) => entry.id !== id));
  }

  return { entries: newestFirst, remove };
}

export function useSavedToggle(entry: Omit<SavedEntry, "savedAt">) {
  const [entries, setEntries] = useAtom(savedAtom());

  const isSaved = entries.some((saved) => saved.id === entry.id);

  function toggle() {
    setEntries((previous) =>
      isSaved
        ? previous.filter((saved) => saved.id !== entry.id)
        : [...previous, { ...entry, savedAt: Date.now() }],
    );
  }

  return { isSaved, toggle };
}
