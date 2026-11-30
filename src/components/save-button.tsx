import { BookmarkIcon } from "#components/bookmark-icon";
import { useSavedToggle, type SavedEntry } from "#lib/saved";
import { hapticTrigger } from "ios-haptics";

export function SaveButton({ entry }: { entry: Omit<SavedEntry, "savedAt"> }) {
  const { isSaved, toggle } = useSavedToggle(entry);

  return (
    <button
      ref={hapticTrigger}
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
