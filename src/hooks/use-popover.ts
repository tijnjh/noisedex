import { cn } from "cn";
import { createElement, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";

// spread the returned props on the element to anchor to; `size` replaces the default fixed width
export function usePopover(content: ReactNode, { size = "w-72" }: { size?: string } = {}) {
  const hasContent = content != null;
  const anchor = `--popover-${useId().replace(/[^\w-]/g, "")}`;

  const [isOpen, setIsOpen] = useState<boolean | "touch">(false);
  const rootRef = useRef<Root>(undefined);

  useEffect(() => {
    if (!isOpen || !hasContent) return;

    const el = document.createElement("div");
    // enter only: the node is removed on close, which keeps a sweep across the grid snappy
    el.className = cn(
      "absolute origin-bottom-left surface transition-[opacity,scale] duration-125 ease-out starting:scale-97 starting:opacity-0 motion-reduce:starting:scale-100",
      isOpen !== "touch" && "pointer-coarse:hidden",
    );

    el.style.cssText = `position-anchor: ${anchor}; bottom: calc(anchor(top) + .75rem); left: anchor(left); position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline`;
    document.body.append(el);

    const root = createRoot(el);
    rootRef.current = root;

    return () => {
      rootRef.current = undefined;
      root.unmount();
      el.remove();
    };
  }, [isOpen, hasContent, anchor]);

  useEffect(() => {
    rootRef.current?.render(
      createElement(
        "div",
        { className: cn("flex flex-col gap-3 p-3 wrap-break-word", size) },
        content,
      ),
    );
  }, [isOpen, hasContent, content, size]);

  const open = (event: { currentTarget: HTMLElement }, touch?: boolean) => {
    setIsOpen(touch ? "touch" : true);
    event.currentTarget.style.setProperty("anchor-name", anchor);
  };

  const close = () => setIsOpen(false);

  return { onMouseEnter: open, onMouseLeave: close, onFocus: open, onBlur: close };
}
