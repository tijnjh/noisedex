import { Tooltip } from "@base-ui/react/tooltip";
import { cn } from "cn";
import { useState, type ReactNode } from "react";

export function usePopover(content: ReactNode, { size = "w-72" }: { size?: string } = {}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState<boolean | "touch">(false);

  const show = (event: { currentTarget: HTMLElement }, touch?: boolean) => {
    setAnchor(event.currentTarget);
    setOpen(touch ? "touch" : true);
  };

  const hide = () => setOpen(false);

  // unmounted on close, so sweeping across chips stays snappy
  const popover = open && content != null && (
    <Tooltip.Root open onOpenChange={(next) => next || hide()}>
      <Tooltip.Portal>
        <Tooltip.Positioner
          anchor={anchor}
          side="top"
          align="start"
          sideOffset={12}
          collisionPadding={12}
          className="z-100"
        >
          <Tooltip.Popup
            className={cn(
              "flex origin-(--transform-origin) flex-col gap-3 surface p-3 wrap-break-word transition-[opacity,scale] duration-125 ease-out data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:data-starting-style:scale-100",
              // taps fire hover too, so phones only show it on a touch hold
              open !== "touch" && "pointer-coarse:hidden",
              size,
            )}
          >
            {content}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );

  return {
    props: { onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: hide },
    show,
    hide,
    popover,
  };
}
