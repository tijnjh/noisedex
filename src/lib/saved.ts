import { useAtom } from "jotai";
import { atomWithStorage } from "jotai/utils";

export type SavedKind = "artist" | "album" | "track";

export interface SavedEntry {
  id: number;
  kind: SavedKind;
  title: string;
  subtitle?: string;
  artwork?: string;
  savedAt: number;
}

export const savedEntriesAtom = atomWithStorage<SavedEntry[]>("saved-for-later", [], undefined, {
  getOnInit: true,
});

export function useSavedEntries() {
  const [entries, setEntries] = useAtom(savedEntriesAtom);

  const newestFirst = [...entries].sort((a, b) => b.savedAt - a.savedAt);

  function remove(id: number) {
    setEntries((previous) => previous.filter((entry) => entry.id !== id));
  }

  return { entries: newestFirst, remove };
}

export function useSavedToggle(entry: Omit<SavedEntry, "savedAt">) {
  const [entries, setEntries] = useAtom(savedEntriesAtom);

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
