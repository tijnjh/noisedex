import { BookmarkIcon } from "#components/bookmark-icon";
import { useSavedToggle, type SavedEntry } from "#lib/saved";

export function SaveButton({ entry }: { entry: Omit<SavedEntry, "savedAt"> }) {
  const { isSaved, toggle } = useSavedToggle(entry);

  return (
    <button
      type="button"
      aria-pressed={isSaved}
      onClick={toggle}
      className={isSaved ? "btn-inverse self-start" : "btn self-start"}
    >
      <BookmarkIcon filled={isSaved} />

      {isSaved ? "saved for later" : "save for later"}
    </button>
  );
}
