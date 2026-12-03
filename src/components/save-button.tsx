import { BookmarkIcon } from "#components/icons/BookmarkIcon";
import { usePopover } from "#components/popover";
import { useSavedToggle, type SavedEntry } from "#lib/saved";
import { cn } from "cn";
import { hapticTrigger } from "ios-haptics";

export function SaveButton({ entry }: { entry: Omit<SavedEntry, "savedAt"> }) {
  const { isSaved, toggle } = useSavedToggle(entry);
  const label = isSaved ? "saved for later" : "save for later";
  const { props, popover } = usePopover(<p>{label}</p>, { size: "w-max" });

  return (
    <>
      <button
        {...props}
        ref={hapticTrigger}
        type="button"
        aria-pressed={isSaved}
        aria-label="Save for later"
        onClick={toggle}
        className={cn(
          isSaved ? "btn-inverse" : "btn",
          "size-9 shrink-0 justify-center self-start px-0",
        )}
      >
        <BookmarkIcon
          // fill-opacity fades where switching fill between none and currentColor couldn't
          fill="currentColor"
          fillOpacity={isSaved ? 1 : 0}
          className="size-5 shrink-0 transition-[fill-opacity] duration-150 ease-out"
          aria-hidden="true"
        />
      </button>

      {popover}
    </>
  );
}
