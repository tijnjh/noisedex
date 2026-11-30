import { BookmarkIcon } from "#components/bookmark-icon";
import { useSavedToggle, type SavedEntry } from "#lib/saved";
import { hapticTrigger } from "ios-haptics";
import { TextMorph } from "torph/react";

export function SaveButton({ entry }: { entry: Omit<SavedEntry, "savedAt"> }) {
  const { isSaved, toggle } = useSavedToggle(entry);

  return (
    <button
      ref={hapticTrigger}
      type="button"
      aria-pressed={isSaved}
      onClick={toggle}
      className={isSaved ? "btn-inverse shrink-0 self-start" : "btn shrink-0 self-start"}
    >
      <BookmarkIcon filled={isSaved} />

      <TextMorph duration={250} ease="cubic-bezier(0.23, 1, 0.32, 1)">
        {isSaved ? "saved for later" : "save for later"}
      </TextMorph>
    </button>
  );
}
