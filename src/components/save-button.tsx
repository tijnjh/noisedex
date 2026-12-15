import { IconStack } from "#components/icon-stack";
import { BookmarkIcon } from "#components/icons/BookmarkIcon";
import { usePopover } from "#components/popover";
import { useSavedToggle, type SavedEntry } from "#lib/saved";
import { cn } from "cn";
import { hapticTrigger } from "ios-haptics";
import { TextMorph } from "torph/react";

export function SaveButton({ entry }: { entry: Omit<SavedEntry, "savedAt"> }) {
  const { isSaved, toggle } = useSavedToggle(entry);
  const label = isSaved ? "saved for later" : "save for later";
  const { props, popover } = usePopover(<p>{label}</p>, { size: "w-max" });

  return (
    <>
      <button
        {...props}
        ref={hapticTrigger}
        data-cuelume-toggle
        type="button"
        aria-pressed={isSaved}
        aria-label="Save for later"
        onClick={toggle}
        className={cn(isSaved ? "btn-inverse" : "btn")}
      >
        <IconStack
          icons={[
            <BookmarkIcon key="unsaved" className="size-5" />,
            <BookmarkIcon key="saved" fill="currentColor" className="size-5" />,
          ]}
          active={isSaved ? 1 : 0}
        />

        <TextMorph duration={250} ease="cubic-bezier(0.23, 1, 0.32, 1)">
          {isSaved ? "saved" : "save"}
        </TextMorph>
      </button>

      {popover}
    </>
  );
}
